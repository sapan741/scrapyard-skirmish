// Promotes the latest Android release from one Google Play track (default: internal)
// to a closed testing track using the Android Publisher v3 REST API.
import crypto from 'node:crypto';

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';

function b64u(input) {
  return Buffer.from(input).toString('base64url');
}

async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const tokenUri = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const header = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({
    iss: sa.client_email,
    scope: SCOPE,
    aud: tokenUri,
    iat: now,
    exp: now + 3600,
  }));
  const signingInput = `${header}.${claim}`;
  const sig = crypto.createSign('RSA-SHA256').update(signingInput).sign(sa.private_key, 'base64url');
  const res = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${signingInput}.${sig}`,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token request failed (${res.status}): ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function api(token, method, url, body) {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : {}; } catch {}
  if (!res.ok) {
    const err = new Error(`Play API ${method} ${url} failed (${res.status}): ${text}`);
    err.status = res.status;
    err.body = text;
    throw err;
  }
  return json;
}

function pickSourceRelease(trackObj) {
  const releases = trackObj?.releases || [];
  if (!releases.length) return null;
  const rank = (r) => {
    const maxVc = Math.max(...(r.versionCodes || [0]).map(Number));
    const statusScore = r.status === 'completed' ? 3 : r.status === 'inProgress' ? 2 : r.status === 'draft' ? 1 : 0;
    return [maxVc, statusScore];
  };
  return [...releases].sort((a, b) => {
    const [va, sa] = rank(a);
    const [vb, sb] = rank(b);
    return vb !== va ? vb - va : sb - sa;
  })[0];
}

function pickClosedTrack(tracks, explicit) {
  if (explicit) return explicit.trim();
  const excluded = new Set(['internal', 'beta', 'production']);
  const closed = tracks
    .map((t) => t.track)
    .filter((name) => name && !excluded.has(name) && !name.includes(':'));
  if (closed.includes('alpha')) return 'alpha';
  if (closed.length > 0) return closed[0];
  return 'alpha';
}

async function main() {
  const saRaw = process.env.PLAY_SERVICE_ACCOUNT_JSON;
  if (!saRaw) {
    console.log('PLAY_SERVICE_ACCOUNT_JSON is not set; skipping closed track promotion.');
    return;
  }
  const sa = JSON.parse(saRaw);
  const pkg = process.env.PACKAGE_NAME || 'in.vanveer.game';
  const sourceTrack = process.env.SOURCE_TRACK || 'internal';
  const explicitTarget = process.env.TARGET_TRACK || '';
  const base = `${API}/${encodeURIComponent(pkg)}`;

  const token = await getAccessToken(sa);
  const edit = await api(token, 'POST', `${base}/edits`, {});
  const editId = edit.id;
  const cleanup = () => api(token, 'DELETE', `${base}/edits/${editId}`).catch(() => {});

  try {
    const { tracks = [] } = await api(token, 'GET', `${base}/edits/${editId}/tracks`);
    console.log('Play tracks summary:');
    for (const t of tracks) {
      const summary = (t.releases || []).map((r) => `${r.name || '?'}[${(r.versionCodes || []).join(',')}]:${r.status}`).join(' | ');
      console.log(`  - ${t.track}: ${summary || '(empty)'}`);
    }

    const src = tracks.find((t) => t.track === sourceTrack);
    const srcRel = pickSourceRelease(src);
    if (!srcRel || !srcRel.versionCodes?.length) {
      throw new Error(`No release found on source track "${sourceTrack}" to promote.`);
    }

    const targetTrack = pickClosedTrack(tracks, explicitTarget);
    const targetObj = tracks.find((t) => t.track === targetTrack);
    const targetVcSet = new Set((srcRel.versionCodes || []).map(String));
    const already = (targetObj?.releases || []).find(
      (r) => r.status === 'completed' && (r.versionCodes || []).some((vc) => targetVcSet.has(String(vc))),
    );
    if (already) {
      console.log(`Version code(s) ${(srcRel.versionCodes || []).join(',')} already active on track "${targetTrack}" (${already.name || ''}).`);
      await cleanup();
      return;
    }

    const releasePayload = {
      name: srcRel.name || undefined,
      versionCodes: srcRel.versionCodes,
      status: 'completed',
      ...(srcRel.releaseNotes?.length ? { releaseNotes: srcRel.releaseNotes } : {}),
    };

    console.log(`Promoting ${srcRel.name || ''} (${srcRel.versionCodes.join(',')}) from "${sourceTrack}" -> "${targetTrack}"...`);
    try {
      await api(token, 'PUT', `${base}/edits/${editId}/tracks/${encodeURIComponent(targetTrack)}`, {
        track: targetTrack,
        releases: [releasePayload],
      });
    } catch (err) {
      if (err.status === 400 && /draft app/i.test(err.body || '')) {
        console.log('App is still in draft state on Play Console; staging closed release as draft.');
        await api(token, 'PUT', `${base}/edits/${editId}/tracks/${encodeURIComponent(targetTrack)}`, {
          track: targetTrack,
          releases: [{ ...releasePayload, status: 'draft' }],
        });
      } else {
        throw err;
      }
    }

    try {
      await api(token, 'POST', `${base}/edits/${editId}:commit`);
      console.log(`Committed closed track release on "${targetTrack}".`);
    } catch (err) {
      if (err.status === 400 && /changesNotSentForReview/i.test(err.body || '')) {
        console.log('Retrying commit with changesNotSentForReview=true (requires sending changes for review in Play Console).');
        await api(token, 'POST', `${base}/edits/${editId}:commit?changesNotSentForReview=true`);
        console.log(`Staged closed track release on "${targetTrack}" (pending Play Console review submission).`);
      } else {
        throw err;
      }
    }
  } catch (err) {
    await cleanup();
    throw err;
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
