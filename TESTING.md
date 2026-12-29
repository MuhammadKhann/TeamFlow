# TeamFlow Manual Verification Checklist

Run the backend and frontend locally and sign in with separate accounts for the owner, leader and member scenarios. Use a disposable test team for destructive tests.

## Authentication
- Register a new account and confirm its workspace is created.
- Sign in with correct and incorrect credentials.
- Reload the page and confirm the session persists.
- Leave the app open until the access token expires and confirm refresh works.
- Log out and confirm protected requests require sign-in.
- Configure SMTP, request a password reset and complete the reset link flow.

## Teams and invitations
- Create, rename and delete a disposable team.
- Add a new member directly and confirm temporary credentials are shown once.
- Invite an existing account and a new email address; copy the token.
- Sign in as the invited email and accept the invitation token.
- Cancel a pending invitation.
- Change a member role as owner; verify non-owners cannot change roles.
- Remove a member and verify the owner cannot be removed.

## Projects and tasks
- Create, edit, change status and delete a project.
- Create a task with an assignee, priority, due date and estimated minutes.
- Edit task details, change assignee and delete a task as an authorized manager.
- As the assigned member, change status and submit an in-progress task for review.
- Approve and reject a submitted task as a different manager; confirm review history.
- Confirm members cannot edit task details or delete tasks.

## Calendar and workload
- Create events of each type, including an all-day event and a project-linked event.
- Edit and delete events as a manager or event creator.
- Confirm unauthorized members cannot modify another user's event.
- Update a member's weekly capacity.
- Review workload recommendations and apply a suggested reassignment when one is available.

## Time tracking and chat
- Start a timer on an assigned task, stop it and verify the saved duration.
- Confirm a user cannot start a timer on another member's task.
- Send chat messages from two accounts and verify live delivery and read receipts.
- Edit and delete a user's own message; confirm another user cannot edit or delete it.

## Final checks
- Check `GET /api/v1/health` reports the database as connected.
- Run `npm run build` in `backend` and `frontend`.
- Test the layout at desktop and mobile widths.
