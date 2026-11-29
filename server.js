import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./config/db.js";
import Canvas from "./models/canvas.js";

dotenv.config();

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || "https://konva-frontend-lac.vercel.app/"
}));

app.use(express.json({ limit: "1mb" }));



// VALIDATE CANVAS DATA

function isValidCanvas(name, shapes) {

  // Check canvas name
  if (typeof name !== "string" || !name.trim()) {
    return false;
  }

  // Check whether shapes is an array
  if (!Array.isArray(shapes)) {
    return false;
  }

  for (const shape of shapes) {

    // Check common properties
    if (
      !shape ||
      typeof shape.id !== "string" ||
      !shape.id.trim() ||
      !Number.isFinite(shape.x) ||
      !Number.isFinite(shape.y) ||
      !Number.isFinite(shape.rotation)
    ) {
      return false;
    }

    // Check rectangle properties
    if (shape.type === "rectangle") {

      if (
        !Number.isFinite(shape.width) ||
        !Number.isFinite(shape.height) ||
        shape.width < 5 ||
        shape.height < 5
      ) {
        return false;
      }

    }

    // Check circle properties
    else if (shape.type === "circle") {

      if (
        !Number.isFinite(shape.radius) ||
        shape.radius < 5
      ) {
        return false;
      }

    }

    // Check text properties
    else if (shape.type === "text") {

      if (
        typeof shape.text !== "string" ||
        !shape.text.trim() ||
        !Number.isFinite(shape.fontSize) ||
        shape.fontSize < 5
      ) {
        return false;
      }

    }

    else {
      return false;
    }

  }

  // Check for duplicate shape IDs
  const ids = shapes.map(shape => shape.id);

  return new Set(ids).size === ids.length;

}



// VALIDATE MONGODB ID


app.param("id", (req, res, next, id) => {

  if (!mongoose.isObjectIdOrHexString(id)) {

    return res.status(400).json({
      message: "Invalid canvas ID"
    });

  }

  next();

});


// TEST API


app.get("/", (req, res) => {

  res.json({
    message: "Server is running"
  });

});



// 1. CREATE A NEW CANVAS


app.post("/api/canvases", async (req, res) => {

  const { name, shapes } = req.body || {};

  if (!isValidCanvas(name, shapes)) {

    return res.status(400).json({
      message: "Invalid canvas data"
    });

  }

  // Save new document in MongoDB
  const canvas = await Canvas.create({
    name,
    shapes
  });

  res.status(201).json(canvas);

});



// 2. GET ALL SAVED CANVASES


app.get("/api/canvases", async (req, res) => {

  // Retrieve all canvases without their shapes
  const canvases = await Canvas.find()
    .select("-shapes")
    .sort({ updatedAt: -1 });

  res.status(200).json(canvases);

});



// 3. OPEN A PARTICULAR CANVAS


app.get("/api/canvases/:id", async (req, res) => {

  const canvas = await Canvas.findById(req.params.id);

  if (!canvas) {

    return res.status(404).json({
      message: "Canvas not found"
    });

  }

  // Return the entire canvas including shapes
  res.status(200).json(canvas);

});



// 4. UPDATE AN EXISTING CANVAS


app.put("/api/canvases/:id", async (req, res) => {

  const { name, shapes } = req.body || {};

  if (!isValidCanvas(name, shapes)) {

    return res.status(400).json({
      message: "Invalid canvas data"
    });

  }

  const canvas = await Canvas.findByIdAndUpdate(
    req.params.id,
    { name, shapes },
    { new: true, runValidators: true }
  );

  if (!canvas) {

    return res.status(404).json({
      message: "Canvas not found"
    });

  }

  res.status(200).json(canvas);

});



// 5. DELETE A CANVAS


app.delete("/api/canvases/:id", async (req, res) => {

  const canvas = await Canvas.findByIdAndDelete(
    req.params.id
  );

  if (!canvas) {

    return res.status(404).json({
      message: "Canvas not found"
    });

  }

  res.status(200).json({
    message: "Canvas deleted successfully"
  });

});



// ERROR HANDLING


app.use((err, req, res, next) => {

  if (
    err.name === "ValidationError" ||
    err.name === "CastError"
  ) {

    return res.status(400).json({
      message: err.message
    });

  }

  if (err.type === "entity.parse.failed") {

    return res.status(400).json({
      message: "Invalid JSON"
    });

  }

  if (err.status === 413) {

    return res.status(413).json({
      message: "Canvas data is too large"
    });

  }

  console.error(err);

  res.status(500).json({
    message: "Internal server error"
  });

});



// CONNECT DATABASE AND START SERVER


const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((err) => console.error(err));
