# Harvest Hub Admin Dashboard

This is the administrative dashboard for the Harvest Hub marketplace, built with Next.js and React. It provides a comprehensive interface for platform administrators to manage users, products, orders, and overall system operations.

## Overview

The Admin Dashboard allows administrators to:

*   View system-wide analytics and key metrics.
*   Manage user accounts (Buyers, Farmers, Riders), including approval of farmer/rider profiles and suspension of accounts.
*   Review and approve/reject product listings.
*   Monitor and manage orders and deliveries.
*   Handle notifications and reviews.
*   Track transactions and payouts.

## Technology Stack

*   **Framework:** Next.js, React
*   **Language:** TypeScript
*   **Styling:** Tailwind CSS
*   **State Management:** Zustand
*   **API Client:** Axios
*   **Charting:** Recharts
*   **UI Components:** Headless UI, Heroicons, Lucide React, custom components.

## Getting Started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

*   Node.js (LTS version recommended)
*   npm or Yarn

### Installation

1.  **Clone the repository:**

    ```bash
    git clone <repository-url>
    cd harvesthub_admin
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    # or yarn install
    ```

3.  **Environment Variables:**

    Create a `.env` file in the root of the `harvesthub_admin` directory. You will typically need the backend API URL:

    *   `NEXT_PUBLIC_API_URL`: The URL of your Harvest Hub Backend (e.g., `http://localhost:5000/api` or your deployed API URL).

### Running the Application

1.  **Start the development server:**

    ```bash
    npm run dev
    # or yarn dev
    ```

2.  Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Build for Production

```bash
npm run build
```

### Start Production Server

```bash
npm run start
```

## Application Structure

This project uses Next.js App Router for file-system based routing.

*   **`app/`**: Contains all pages and layouts.
    *   `layout.tsx`: Root layout for the application.
    *   `page.tsx`: The main entry page, which redirects to the dashboard.
    *   `dashboard/`: Contains the main dashboard pages and their layouts.
    *   `login/`: Authentication-related pages for admin login.
*   **`components/`**: Reusable React components, categorized by `layout`, `dashboard`, and `ui`.
*   **`constants/`**: Global constants.
*   **`hooks/`**: Custom React hooks (e.g., `useOrders`, `useProduct`, `useSidebar`).
*   **`lib/api/`**: API service files for interacting with the backend, organized by resource (e.g., `buyer.ts`, `farmers.ts`, `order.ts`, `products.ts`, `riders.ts`).
*   **`public/`**: Static assets.
*   **`types/`**: TypeScript type definitions.

## State Management (Zustand)

Zustand is utilized for managing client-side application state, such as sidebar visibility, user authentication status, and data fetched from the API that needs to be shared across components.

## API Integration

The dashboard communicates with the Harvest Hub Backend using `axios`. API calls are encapsulated within service files in `lib/api/`, providing a clear separation of concerns and making API interactions organized and testable. These services handle data fetching, error handling, and data transformation where necessary.

## Styling

Tailwind CSS is used for utility-first styling, enabling rapid UI development and consistent design. Global styles are defined in `app/globals.css`.

## Deployment

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme).

For more details, refer to the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying).

## Contributing

(Details on contributing will be added here, including coding standards, testing, and pull request guidelines.)

## License

(License information will be added here.)