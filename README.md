c# Secure Notes App

A secure notes taking application with integrated password manager, built with React, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Secure Authentication**: Email-based sign up/sign in powered by Supabase Auth
- **Notes Management**: Create, read, update, and delete notes with title and description
- **Date-based Search**: Filter notes by specific date
- **Password Manager**: Built-in secure password storage with website/username tracking
- **Password Generator**: Auto-generate strong passwords
- **Copy to Clipboard**: One-click password copying
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Supabase (Auth + Database)
- Lucide React Icons
- date-fns

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

1. Go to your Supabase project dashboard: https://hpluomumvlyigichbfuj.supabase.co
2. Open the SQL Editor
3. Run the SQL from `supabase-schema.sql` to create the tables and policies

### 3. Environment Variables

The `.env` file is already configured with your Supabase credentials:

```
VITE_SUPABASE_URL=https://hpluomumvlyigichbfuj.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Run the App

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Database Schema

### Notes Table
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key to auth.users)
- `title`: Text
- `description`: Text
- `created_at`: Timestamp
- `updated_at`: Timestamp

### Passwords Table
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key to auth.users)
- `website`: Text
- `username`: Text
- `password`: Text (encrypted in transit, stored securely)
- `notes`: Text
- `created_at`: Timestamp
- `updated_at`: Timestamp

## Security

- Row Level Security (RLS) ensures users can only access their own data
- All data is encrypted in transit via HTTPS
- Passwords are stored in the database and protected by RLS policies
- Authentication is handled securely by Supabase Auth
