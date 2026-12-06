# Directory profiles and outside asset links

The directory keeps accepted external listings distinct from Aim4price accounts. Internal accounts receive the existing lead flow. External businesses continue through the same Email/WhatsApp sharing component as a normal outside share.

Google profile fields are fetched on selection using the configured `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` and the listing's Google place ID. Maps JavaScript and Places access must be enabled for that key; restrict it to approved site origins. Photos, ratings, review counts and opening hours appear only when returned. These fields and their attributions stay in browser memory, rather than being copied into business records. Confirmed listing details remain the fallback. No Google key or billing settings are changed by this PR.

For recipient-specific requests with protected reports and manual business onboarding, see [Business directory and guest leads](business-network.md). External directory businesses default to that lead mode. The simpler mode below remains available under **Message & attachments**.

## Basic asset page links

Create an asset link in the outside-share panel, then include it in the email/WhatsApp message or copy it. The link opens `/asset-share/<random-token>`. Recipients sign in with a business account to view the assets. Owners can open links to their own assets. Reopen outside sharing for the same selection and photo choice to find or disable that link.

- Links have no automatic expiry. Creation reuses an active link for the same account, asset selection and photo choice.
- Details are a saved snapshot. Disable the old link and create another to share updated details.
- After sign-in, the basic share shows the selected asset cards and any included photos.
- Only authenticated, active owner/dealer accounts with register access can create/manage links. Every selected asset must belong to the authenticated account. Delegated accountant access cannot publish another owner's assets.
- Reading an asset requires a permitted account, the 256-bit link token, an active share and continued ownership by the sender. Revocation, deletion or transfer makes the page unavailable.
- Basic shares use an explicit list of permitted fields. Private documents, notes, finance data, owner identifiers, QR codes and location history are excluded. In this basic mode, reports remain separate attachments. Lead mode instead stores selected PDFs privately and checks recipient access on every download.
- Optional photos reference existing saved media; this is not an independent photo archive. Removing a saved file can remove that photo from an older snapshot.
- Pages are dynamic, no-store, no-referrer and excluded from indexing. Forwarded links use the same account and recipient checks.

Migration `111-asset-share-links.sql` adds the durable links table and unique active-selection index. The server also initializes this idempotent schema on first use, consistent with existing database helpers. No existing asset or lead tables are changed.

Validation: `npm run typecheck`; `node --test tests/asset-share-links.test.cjs`; existing external-share/file-share/business-network tests; `CANVAS_BROWSER_PATH=/path/to/chromium node scripts/verify-asset-share-links.cjs`; `scripts/verify-directory-sharing.cjs`. Browser fixtures are local only and are removed by the runners. Google browser validation uses a mocked API response; the deployed key still needs a live smoke test after configuration.
