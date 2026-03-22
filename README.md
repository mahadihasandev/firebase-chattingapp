# BartaBox Chatting App

A modern, real-time web chat application built with Next.js, Firebase, and Tailwind CSS. Previously an Expo project, it has been optimized specifically for the web for faster performance.

## 🚀 Tech Stack

- **Frontend Framework:** [Next.js 15](https://nextjs.org/) & [React 19](https://react.dev/)
- **Backend Service:** [Firebase](https://firebase.google.com/) (Authentication, Firestore, Storage)
- **State Management:** [Redux Toolkit](https://redux-toolkit.js.org/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **UI Primitives:** Custom components using [Radix UI](https://www.radix-ui.com/) (@radix-ui/react-dialog, @radix-ui/react-tabs)
- **Animations:** [Framer Motion](https://www.framer.com/motion/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Notifications:** [Sonner](https://sonner.emilkowal.ski/)

## 📦 Getting Started

### 1. Install dependencies

`ash
npm install
`

### 2. Configure Environment

Create a .env.local file in the root directory with your Firebase configuration. You can pull these values from your Firebase Console.

`env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
`

### 3. Run the development server

`ash
npm run dev
`

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 🛳️ Deployment & Production

To run the optimized version for production (which is significantly faster than dev mode):

`ash
npm run build
npm start
`

## 📂 Project Structure

- \pp/\ - Next.js App Router endpoints (login, chat layout, messages, settings, etc.)
- \components/\ - Reusable UI elements (chat sidebars, message UIs) and primitives (buttons, inputs).
- \store/\ - Global state management with Redux (userSlice, chatSlice).
- \lib/\ - App utilities including Firebase initialization (\irebase.js\).
