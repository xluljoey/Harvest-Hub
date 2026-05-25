# Welcome to Harvest Hub Mobile App 👋

This is the mobile client for the Harvest Hub farm-to-table marketplace, built with Expo and React Native. It provides distinct user experiences for Buyers, Farmers, and Riders.

## Overview

The Harvest Hub Mobile App allows users to:

*   **Buyers:** Browse products, add to cart, place orders, make payments, track deliveries, and review products/riders.
*   **Farmers:** List and manage their products, view and fulfill orders, and manage their profile and verification status.
*   **Riders:** Receive and manage delivery assignments, update delivery statuses, and track their earnings.
*   All users can manage their profiles, receive notifications, and communicate through in-app messaging.

## Technology Stack

*   **Framework:** Expo, React Native
*   **Language:** TypeScript
*   **Navigation:** Expo Router
*   **State Management:** Zustand
*   **API Client:** Axios
*   **UI Toolkit:** React Native components, custom themed components
*   **Icons:** `@expo/vector-icons`, `expo-symbols`

## Getting Started

These instructions will get you a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

*   Node.js (LTS version recommended)
*   npm or Yarn
*   Expo CLI (`npm install -g expo-cli`)
*   An Android emulator, iOS simulator, or a physical device with the Expo Go app installed.

### Installation

1.  **Clone the repository:**

    ```bash
    git clone <repository-url>
    cd harvestHub
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    # or yarn install
    ```

3.  **Environment Variables:**

    Create a `.env` file in the root of the `harvestHub` directory. You will typically need the backend API URL:

    *   `EXPO_PUBLIC_API_URL`: The URL of your Harvest Hub Backend (e.g., `http://localhost:5000/api` or your deployed API URL).

### Running the Application

1.  **Start the Expo development server:**

    ```bash
    npx expo start
    ```

2.  **Open the app:**

    *   Scan the QR code with your Expo Go app (iOS/Android).
    *   Press `a` to open in an Android emulator.
    *   Press `i` to open in an iOS simulator.
    *   Press `w` to open in a web browser (for development and testing purposes).

## Application Structure

The application uses [Expo Router](https://docs.expo.dev/router/introduction/) for file-system based routing, which simplifies navigation and deep linking.

*   **`app/`**: Contains all screens and navigation routes.
    *   `_layout.tsx`: Root layout and navigation configuration.
    *   `index.tsx`: Initial screen, handles redirection based on authentication status and user role.
    *   `(auth)/`: Authentication-related screens (welcome, login, register, password reset).
    *   `(buyer)/`: Buyer-specific screens and navigation tabs.
    *   `(farmer)/`: Farmer-specific screens and navigation tabs.
    *   `(rider)/`: Rider-specific screens and navigation tabs.
*   **`components/`**: Reusable UI components, categorized by `common`, `ui`, and role-specific folders.
*   **`constants/`**: Global constants like theme colors, categories, etc.
*   **`hooks/`**: Custom React hooks for various functionalities.
*   **`navigation/`**: (Older navigation files, primarily superseded by Expo Router's file-based approach).
*   **`store/`**: Zustand stores for global state management.
*   **`api/`**: API service definitions (e.g., `products.ts`, `auth.ts`) for interacting with the backend.
*   **`assets/`**: Static assets like images.
*   **`utils/`**: Utility functions.
*   **`types/`**: TypeScript type definitions.

## State Management (Zustand)

Zustand is used for managing the global state of the application. Key stores include:

*   `authStore.ts`: Manages user authentication status, user data, and session tokens.
*   `cartStore.ts`: Handles shopping cart state (items, quantities, totals).
*   `ordersStore.ts`: Manages order-related data for buyers, farmers, and riders.
*   `useProductStore.ts`: Handles product listings and filtering.
*   `notificationsStore.ts`, `messageStore.ts`: For real-time notifications and in-app messaging.
*   `farmerStore.ts`, `riderStore.ts`: Role-specific data and actions.

## API Consumption

The mobile app interacts with the Harvest Hub Backend using `axios`. API service files in the `api/` directory abstract the API calls, making it easier to manage requests and responses. Authentication tokens (JWTs) are stored securely (e.g., using `AsyncStorage`) and sent with authenticated requests.

## Theming

The app supports light and dark themes. `useColorScheme.ts` and `useThemeColor.ts` hooks, along with `constants/theme.ts`, provide a consistent theming solution.

## Troubleshooting

*   **Network Request Failed:** Ensure your backend server is running and `EXPO_PUBLIC_API_URL` in your `.env` file points to the correct address. If using `localhost` with a physical device, ensure your device is on the same network and replace `localhost` with your machine's local IP address.
*   **Dependencies:** If you encounter issues after installing dependencies, try clearing the npm cache (`npm cache clean --force`) and reinstalling (`npm install`). You might also need to reset your Expo cache (`npx expo start --clear` or `npm start -- -c`).
*   **Resetting Project:** If you wish to start with a clean `app` directory, you can run `npm run reset-project`.

## Contributing

(Details on contributing will be added here, including coding standards, testing, and pull request guidelines.)

## License

(License information will be added here.)