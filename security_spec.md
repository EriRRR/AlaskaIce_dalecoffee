# Security Specification — Alaska Ice · Dale Coffee CMS

## 1. Two-Tier Role Verification (Owner vs. Café Staff)
- **Owner (`isOwner()`)**: Verified Google account matching `erickraulrodriguez1104@gmail.com` with `email_verified == true`. Can manage **all content** (site texts, images, menu, posts) AND can **add, pause, or remove authorized staff emails** in `/staff/{staffId}`.
- **Café Staff (`isStaff()`)**: Any verified Google account (`email_verified == true`) whose normalized lowercase email exists in `/staff/{emailDocId(email)}` with `active == true`, or is the Owner. Staff can edit menu items, site content, posts, and media assets, **but cannot escalate privileges or edit `/staff`**.
- **Public Visitors**: Can read published storefront data (`siteConfig/main`, `menuItems`, `posts`, `mediaAssets`) without signing in, and have **zero access** to `/staff` (PII isolated).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `siteConfig/main` -> Denied.
2. Signed-in stranger (not in `/staff`) attempting to `create` a `PostItem` -> Denied (`isStaff()` false).
3. Active staff member attempting to `create` or `delete` a record in `/staff` -> Denied (`isOwner()` required).
4. Disabled staff member (`active: false` in `/staff`) trying to edit `menuItems` -> Denied (`get(...).data.active == true` fails immediately).
5. Unverified email spoof (`email_verified: false`) matching owner email -> Denied.
6. Stranger attempting `list` on `/staff` to scrape staff emails -> Denied (`allow list: if isOwner()`).
7. Oversized image payload (> 400KB) in `mediaAssets` -> Denied (`size() <= 360000`).
8. Invalid image URI scheme (`javascript:alert(1)`) -> Denied (`isValidImageRef` enforces `/assets/`, `https://`, or `data:image/`).
9. Shadow field injection (`{ adminOverride: true }`) on any collection -> Denied (`hasOnly` check).
10. Immutable `createdAt` or `addedBy` tampering on `update` -> Denied.
11. Poisoned path ID containing `/` or `..` -> Denied (`isValidId` regex check).
12. Forged `updatedAt` timestamp not equal to `request.time` -> Denied.
