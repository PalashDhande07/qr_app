# QR Studio — Link to QR & Photo to QR Generator

A full-stack **Link-to-QR** and **Photo-to-QR** web application featuring a crisp white-and-blue React frontend and a structured Express + Mongoose + Cloudinary backend.

## Project Structure

```
my-app/
├── package.json                  # Workspace helper scripts
├── scripts/dev.js                # Runs client + server together
├── client/                       # React frontend (white & blue theme)
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── GeneratorCard.js
│       │   ├── Navbar.js
│       │   ├── QrHistorySection.js
│       │   └── QrPreviewCard.js
│       ├── services/
│       │   └── qrApi.js
│       ├── App.css
│       ├── App.js
│       └── index.css
└── server/                       # Express backend (MVC structure)
    ├── .env                      # Environment credentials (MongoDB + Cloudinary)
    ├── .env.example
    ├── server.js                 # App entry point
    ├── tests/
    │   └── qr.test.js            # Backend API & utility tests
    └── src/
        ├── app.js
        ├── config/
        │   ├── cloudinary.js     # Cloudinary v2 config, stream upload & asset cleanup
        │   └── db.js             # Mongoose MongoDB connection + fallback detection
        ├── controllers/
        │   └── qrController.js   # Link QR, Photo QR, Download PNG/SVG, Access redirect, Delete
        ├── middleware/
        │   ├── errorHandler.js
        │   └── upload.js         # Multer memory upload & image validation
        ├── models/
        │   └── QrCode.js         # Mongoose Schema + local JSON fallback adapter
        ├── routes/
        │   ├── index.js
        │   └── qrRoutes.js
        └── utils/
            ├── localStore.js
            └── qrGenerator.js
```

## Setup & Environment Variables

1. Configure `server/.env` with your MongoDB URI and Cloudinary credentials:
   ```env
   PORT=5000
   CLIENT_URL=http://localhost:3000
   MONGO_URI=mongodb://127.0.0.1:27017/qr_studio

   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   CLOUDINARY_FOLDER=qr-studio/photos
   ```
   > If MongoDB is not running locally, the server automatically falls back to `server/data/qr-records.json` so you can still test Link-to-QR right away.

2. Run both backend and frontend together from `my-app/`:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:5000`

## API Endpoints

- `GET /api/health` — Database and Cloudinary readiness status
- `POST /api/qr/link` — Generate a QR code from a URL
- `POST /api/qr/photo` — Upload a photo to Cloudinary (`photo` multipart field) and generate a QR code
- `GET /api/qr` — List saved QR codes (`?type=link|photo&search=...`)
- `GET /api/qr/:id` — Get a single QR record
- `GET /api/qr/:id/download?format=png|svg&size=640` — Download QR image as PNG or SVG
- `GET /api/qr/:id/access` & `GET /r/:shortCode` — Increment scan count and redirect to the link or Cloudinary photo
- `DELETE /api/qr/:id` — Delete QR record and clean up Cloudinary asset
