# Blog Management Platform

A modern, full-stack platform for managing blogs, posts, and comments. This system features role-based access control, allowing administrators and authors to collaborate seamlessly.

## Features

- **Role-Based Access**: Distinguishes between `ADMIN` and `AUTHOR` roles with specific permissions.
- **Post Management**: Create, edit, publish, and delete blog posts using a comprehensive rich text interface.
- **Drafts & Publishing**: Manage post statuses seamlessly between drafts and published content.
- **Commenting System**: Users can comment on published posts.
- **Responsive Dashboard**: A unified dashboard for viewing post metrics, recent drafts, and statistics tailored to your role.

## Technologies Used

- **Frontend**: React, Vite, Tailwind CSS, Lucide React (for icons)
- **Routing**: React Router DOM
- **Authentication**: JWT-based authentication flow (Access & Refresh tokens)
- **Data Validation**: Zod for frontend schema validation

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the local server port to view the application.

## Development

The frontend is built using Vite for extremely fast hot-module replacement and optimized builds. The application integrates directly with the backend API, expecting standardized response payloads and pagination.
