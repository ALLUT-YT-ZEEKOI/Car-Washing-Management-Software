# Bayline — Car Wash Management

A dependency-free, mobile-first car wash studio app (HTML, CSS, vanilla JS). Open `index.html` in a browser; data is saved in `localStorage`.

## Features

- **Overview**: today's bookings, revenue, queue and completed washes, a pending-payments alert, and a live wash floor.
- **Live bays**: each active wash shows its stage (Prep, Foam wash, Rinse, Drying, Final check), a progress bar and the minutes left.
- **Bookings**: create, edit and cancel bookings. Each booking has a phone number, vehicle type (SUV surcharge), add-ons, notes and a live price total. Search and filter chips let you narrow the list.
- **Walk-ins and check-in**: check in a scheduled booking, or add a walk-in straight to the queue.
- **Wash queue**: waiting vehicles in first-come order with wait times, plus today's arrivals still to check in.
- **Bay assignment**: choose a bay and a washer when a wash starts.
- **Payments**: collect by UPI, cash or card when a wash finishes, or mark it as due. Paid washes get a printable receipt that can also be sent on WhatsApp.
- **Customers**: contact details, lifetime spend, visit history, a "Regular" badge, and book-again.
- **Services**: packages, add-ons and pricing.
- **Reports**: 7-day revenue chart, popular services, payment-method split and output per washer.

## Mobile

Below 860px the app switches to an app-style layout: a bottom tab bar with a floating "+" booking button, bottom-sheet dialogs with sticky action buttons, and tables that become cards. All animations respect `prefers-reduced-motion`.
