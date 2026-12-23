# VicAnn Grill & Burgers Website

## Overview
This is a **work-in-progress website** for VicAnn Grill & Burgers. The project is built with **HTML, CSS, and JavaScript**.  
The goal is to create a responsive, visually appealing site to showcase the menu, location, and services of the restaurant.

## Features
- Hero burger that lands on load and comes apart layer by layer as you scroll
- Installable as an app on phones and computers, and opens without a connection
- Loading screen, in the installed app only, where the grill heats up and opens onto the homepage
- Six pages: home, menu with filters, combos, our story, gallery, and visit with a booking form
- Light and dark theme. It follows the device until someone uses the switch, then remembers their choice
- Responsive design for desktop and mobile, with reduced-motion support

## Files
- `index.html`, `menu.html`, `combos.html`, `story.html`, `gallery.html`, `visit.html`: the pages. The header and footer are repeated in each, so change them in all six
- `vicAnn_Grill.css`, `vicAnn_Grill.js`: styles and behaviour shared by every page
- `photos/`: all photos on the site, free to use from Unsplash
- `manifest.webmanifest`, `icons/`: the app's name, colours and icons
- `sw.js`: saves the site for offline use. Raise the number in `CACHE` after replacing a photo under the same file name, and add any new page to `PAGES`
- `burger/`: the hero burger split into four layers, plus the header logo
- `fonts/`: Shrikhand and Hanken Grotesk (both SIL Open Font License)
  `cedi.woff2` adds a matching ₵ sign, which Hanken Grotesk lacks

The `.jpeg` files in the main folder are the earlier photos and are no longer shown.

> ⚠️ **Note:** This project is currently under development. Features and content are being added gradually.

## Technologies Used
- HTML5
- CSS3
- JavaScript

## How to View
1. Clone or download the repository
2. Open `index.html` in a web browser to see the current progress

## Contribution
This is a personal project, but feedback and suggestions are welcome.

---

