# Sign-in and saved chats

The site works without any of this. Sign-in uses Google's Firebase, and saved chats use a MongoDB database. Without them, the site says that sign-in is not set up, and chats last until the page is closed.

## 1. Turn on sign-in

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com/).
2. Under **Authentication → Sign-in method**, turn on **Google**, **Email/Password** and **Anonymous** (the "guest" button).
3. Under **Authentication → Settings → Authorized domains**, add the address of your site. `localhost` is already there.
4. Under **Project settings → Your apps**, add a web app. Copy these three values into `frontend/.env.local`, or into your website host's settings:

   ```dotenv
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   ```

   These three are not secret: every visitor's browser receives them. Restart `npm run dev`, or build the site again, after changing them.
5. Under **Project settings → Service accounts**, generate a private key. Put the whole file on one line in `backend/.env`:

   ```dotenv
   FIREBASE_SERVICE_ACCOUNT={"type":"service_account", ...}
   ```

   **This one is secret.** Anyone who has it controls your sign-in. Never commit it or put it in a frontend setting.

## 2. Save chats

Create a MongoDB database, for example a free one at [mongodb.com/atlas](https://www.mongodb.com/atlas), and put its address in `backend/.env`. It contains a password, so it is secret too.

```dotenv
MONGODB_URI=mongodb+srv://...
```

Chats go in the `chat_sessions` collection of a database named `aitutor`. A student sees only their own chats and can delete them from **Recent Chats** in the sidebar.

## What is saved where

| What | Where |
| --- | --- |
| Studio projects, notes and exercises | The student's own browser |
| Chats of signed-in students | The database |
| Learning progress of signed-in students | Files in `backend/data/student_bars/` on the server |
| Uploaded textbooks | Files in `backend/data/user_textbooks/` on the server |

Many hosts erase files on the server at every update, so the last two need a permanent disk there.
