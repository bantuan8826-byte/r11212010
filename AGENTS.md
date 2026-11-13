<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Cash pickup orders are stored separately from Shopify orders; validate cart contents and prices against Shopify server-side before privileged insert, keeping private order reads admin-only.
- Automatic admin allocation runs only on confirmed email, serialized with capacity changes by a shared transaction lock; never derive roles from client storage or user metadata.
- Keep main-account identity in protected admin settings; owner-only security RPCs and administrator grant/revoke operations enforce ownership in the database under the allocation lock so secondary admins cannot escalate privileges.
