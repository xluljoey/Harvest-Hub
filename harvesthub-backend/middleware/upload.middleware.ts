import multer from "multer";

const storage = multer.memoryStorage();

const fileFilter = (
  req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG, and WebP images are allowed"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const uploadFarmerDocs = upload.fields([
  { name: "idDocument", maxCount: 1 },
  { name: "farmImages", maxCount: 4 },
  { name: "avatar", maxCount: 1 },
]);

export const uploadRiderDocs = upload.fields([
  { name: "idDocument", maxCount: 1 },
  { name: "driversLicense", maxCount: 1 },
  { name: "vehicleImage", maxCount: 1 },
  { name: "avatar", maxCount: 1 },
]);

export const uploadBuyerAvatar = upload.fields([
  { name: "avatar", maxCount: 1 },
]);
