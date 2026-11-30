# Releasing Scrapyard Skirmish on Google Play

Everything is prepared in the repository. These are the steps only the account owner can do.

## 1. Create the developer account (one time)
1. Go to https://play.google.com/console and sign in with the Google account that should own the game.
2. Choose an individual account, pay the one-time US$25 fee and complete identity verification. Verification can take a few days.
3. New personal accounts must run a closed test with at least 12 testers for 14 days before production access is granted. Plan for this: invite friends to the closed test (step 5).

## 2. Store the upload key safely (one time)
You received `upload-key.jks` and `secrets.txt` separately. They are not in the repository and must never be committed.
1. Save both files somewhere private and backed up, such as a password manager or encrypted drive.
2. Google Play App Signing holds the real app signing key, so if this upload key is ever lost or leaked, Google can reset it for you. Keep it safe anyway.

## 3. Add the key to GitHub (one time)
Open https://github.com/sapan741/scrapyard-skirmish/settings/secrets/actions and add four repository secrets with **New repository secret**:

| Name | Value |
| --- | --- |
| UPLOAD_KEYSTORE_BASE64 | the full contents of `upload-key.jks.base64` |
| KEYSTORE_PASSWORD | the KEYSTORE_PASSWORD value from `secrets.txt` |
| KEY_ALIAS | upload |
| KEY_PASSWORD | the KEY_PASSWORD value from `secrets.txt` |

## 4. Build the release bundle
1. Open https://github.com/sapan741/scrapyard-skirmish/actions/workflows/release.yml
2. Click **Run workflow**, then **Run workflow** again.
3. When it finishes (about 5 minutes), open the run and download **play-store-bundle**. Inside is `scrapyard-skirmish-release.aab`.

Each run gets a higher version code automatically, so you can upload new builds without editing anything.

## 5. Create the app and upload
1. In Play Console: **Create app**. Name: Scrapyard Skirmish. Default language: English. App or game: Game. Free.
2. Fill in **Store listing** using `store/listing.md` and upload the icon, feature graphic and screenshots from this folder.
3. Complete every item under **App content** using the answers in `store/listing.md`.
4. **Testing > Closed testing**: create a track, add testers (email list or a Google Group), upload the `.aab` and roll it out. Share the opt-in link with your testers.
5. After the 14-day closed test with 12 or more testers, apply for production access, then promote the build to **Production**.

## 6. Updating the game later
1. Push changes to `main` as usual. The web version and test APK update automatically.
2. When you want a store update: bump `VERSION` in `js/config.js`, `version` in `package.json` and `versionName` in `android/app/build.gradle`, push, then run the release workflow again and upload the new `.aab`.

## Naming rule
Never use "Mini Militia", "Doodle Army" or any other game's name, logo or screenshots in the title, description, keywords or graphics. It is the fastest way to get a listing removed.
