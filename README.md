# 🚌 Chennai Bus Stop Alarm

**Never miss your bus stop again.**

Chennai Bus Stop Alarm is a mobile-first web application designed to help daily commuters avoid missing their destinations while travelling by bus. It uses GPS-based location tracking to monitor the user's distance from a selected bus stop and triggers an alert when they approach it.

The application aims to make everyday bus journeys more convenient through a simple interface, real-time location updates, and customizable proximity notifications.

## ✨ Features

- **GPS-Based Location Tracking** – Track your current location using the browser's Geolocation API.
- **Destination Selection** – Set your desired bus stop as the destination.
- **Proximity Alerts** – Receive an alert when you approach your selected stop.
- **Customizable Alert Radius** – Adjust the distance at which the alarm is triggered.
- **Sound Alerts** – Get an audible notification when nearing your destination.
- **Vibration Alerts** – Receive vibration feedback on supported devices.
- **Browser Notifications** – Display notifications when permission is granted and supported.
- **Saved Stops** – Save frequently used destinations for quick access.
- **Mobile-First Design** – Optimized for smartphones and convenient use while travelling.
- **No Account Required** – Use the application without creating an account.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Responsive interface and styling |
| JavaScript | Application logic and interactions |
| Geolocation API | Accessing the user's location |
| Notifications API | Browser notifications |
| Vibration API | Vibration feedback on supported devices |
| LocalStorage | Saving user preferences and destinations |
| Leaflet / OpenStreetMap | Map integration, if configured |

## ⚙️ How It Works

1. Open the application and allow location access.
2. Select or enter your destination bus stop.
3. Set your preferred alert distance.
4. Start location tracking.
5. The application periodically checks your current location and calculates the distance to your destination.
6. When you enter the configured alert radius, the application triggers the available alert mechanisms.

### Distance Calculation

The application can use the **Haversine Formula** to calculate the geographical distance between the user's current GPS coordinates and the selected destination.

This allows the application to estimate how far the passenger is from their bus stop.

## 📱 Compatibility

- Designed primarily for mobile browsers.
- Supports modern browsers with Geolocation API support.
- Sound, vibration, and notifications depend on browser and device compatibility.
- Location accuracy depends on GPS signal quality and device settings.

**Important:** Continuous location tracking is not guaranteed when the browser is minimized, the phone is locked, or the operating system suspends the browser. For reliable background tracking, a native mobile application may be required.

## 🚀 Getting Started

### Prerequisites

- A modern web browser.
- Location services enabled on your device.
- A development environment such as VS Code.

### Installation

Clone the repository:

```bash
git clone https://github.com/vyash-2214/chennai-bus-stop-alarm.git
```

Navigate to the project directory:

```bash
cd chennai-bus-stop-alarm
```

Install dependencies if the project uses a package manager:

```bash
npm install
```

Start the development server (for projects configured with Vite):

```bash
npm run dev
```

Open the local URL displayed in your terminal.

> If the project uses a different setup, follow the commands defined in its `package.json`.

## 🔐 Permissions

The application may request the following permissions:

- **Location:** Required to track the user's position.
- **Notifications:** Required for browser notifications.
- **Sound and Vibration:** Subject to browser and device support.

Location information is used for the application's tracking functionality. No location history should be collected or transmitted unless explicitly implemented and disclosed.

## 🔮 Future Improvements

- More reliable background location tracking through a native Android application.
- Route-aware destination detection.
- Integration with public transport and bus route information.
- Improved GPS accuracy and alert reliability.
- Offline support through Progressive Web App capabilities.
- Multiple destination and journey management.

## 🎯 Project Objective

The goal of Chennai Bus Stop Alarm is to solve a simple but common commuting problem: passengers often miss their bus stops because they are distracted, tired, unfamiliar with the route, or travelling during crowded journeys.

By using browser-based location technologies, this project demonstrates how web applications can solve practical, real-world problems.

## 👨‍💻 Developer

**S. Vyash**

B.E. Computer Science and Engineering

- GitHub: [@vyash-2214](https://github.com/vyash-2214)
- LinkedIn: [Connect on LinkedIn](https://www.linkedin.com/in/s-vyash-1a3718304/)

---

*Built to make everyday bus journeys a little easier.*
