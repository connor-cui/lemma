# One-time setup: Meta app, token, GitHub secrets

You need a parent (who owns the Meta developer account and app), the owner (who has the
@lemma_math_prep login and admin on github.com/connor-cui/lemma) and about 30 minutes.
The publisher uses the **Instagram API with Instagram Login**. No Facebook Page is needed.

**Meta app (parent, on a computer)**
1. Go to developers.facebook.com, log in with your Facebook account and click **Get started**.
   Verify your phone or email when asked.
2. Click **My Apps** > **Create app**. Name it "Lemma Publisher" and use your own email as the
   contact. For the use case, pick **Manage messaging & content on Instagram**. For the business
   portfolio, pick "I don't want to connect a business portfolio yet". Then click **Create app**.
3. In the app, open **Use cases** > **Customize** (next to the Instagram use case) > **Permissions**.
   Make sure these three are added: `instagram_business_basic`,
   `instagram_business_content_publish` and `instagram_business_manage_comments`.
4. Open **API setup with Instagram login**. Under **Generate access tokens**, click **Add account**.
   The owner logs in as @lemma_math_prep and taps **Allow**. If Meta sends a tester invite
   instead, accept it at instagram.com > Settings > **Apps and websites** > **Tester invites**.
5. The app can stay in **Development** mode. Publishing to your own account needs no App Review.

**Token and user ID (parent and owner together)**
6. On the same page, click **Generate token** next to lemma_math_prep, log in again if asked and
   copy the token. This is the long-lived token. It lasts 60 days, and the monthly refresh
   workflow keeps it alive. Don't paste it into chats, emails or files. It goes straight into
   GitHub in step 9.
7. The number shown next to the account name on that page is **IG_USER_ID**. To check it, run this
   in a terminal: `curl "https://graph.instagram.com/v24.0/me?fields=user_id,username&access_token=TOKEN"`.
   Use the `user_id` value.
8. If the token ever stops working (expired, password changed, app removed), repeat step 6 and
   update the secret.

**GitHub secrets (owner)**
9. On github.com (the mobile app can't edit secrets, so on a phone use the browser in desktop
   mode), open connor-cui/lemma > **Settings** > **Secrets and variables** > **Actions** >
   **New repository secret**. Add:
   - `IG_ACCESS_TOKEN`: the token from step 6
   - `IG_USER_ID`: the number from step 7
10. Optional, so the monthly refresh can save new tokens itself: go to github.com > your picture >
    **Settings** > **Developer settings** > **Personal access tokens** > **Fine-grained tokens** >
    **Generate new token**. Set Repository access to "Only select repositories" > connor-cui/lemma,
    and Permissions to **Secrets: Read and write**. Then add the token as the secret `GH_PAT`.
11. Optional, needed for carousels and single images, which Instagram fetches from a public URL
    (reels upload directly). In the Cloudflare dashboard, go to **R2** > **Create bucket**
    `lemma-ig`. Then **Settings** > **Public access** > **r2.dev subdomain** > **Allow**, and copy
    the public URL. Next, **R2** > **Manage API tokens** > **Create API token** with "Object Read &
    Write" on that bucket. Add these secrets:
    - `MEDIA_BASE_URL`: the public URL
    - `R2_ACCOUNT_ID`: the Cloudflare account ID
    - `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`: from the API token
    - `R2_BUCKET`: `lemma-ig`

**Check it works (owner)**
12. Go to GitHub > **Actions** > **Instagram publish** > **Run workflow**, tick **Dry run** and click
    **Run workflow**. The log lists what would be posted. Untick Dry run, and the hourly runs
    take over.
13. Go to **Actions** > **Instagram token refresh** > **Run workflow**. It should end with "Token
    refreshed". Meta only refreshes tokens that are at least 24 hours old, so run it the next day.
