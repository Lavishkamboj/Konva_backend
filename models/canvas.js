import mongoose from "mongoose";

const shapeSchema = new mongoose.Schema({
  id: { type: String, required: true },

  type: {
    type: String,
    enum: ["rectangle", "circle", "text"],
    required: true
  },

  x: { type: Number, required: true },
  y: { type: Number, required: true },

  rotation: { type: Number, default: 0 },

  fill: {
    type: String,
    required: true,
    match: /^#[0-9a-fA-F]{6}$/
  },

  width: { type: Number, min: 5 },
  height: { type: Number, min: 5 },
  radius: { type: Number, min: 5 },
  fontSize: { type: Number, min: 5 },

  text: String
}, { _id: false });

const canvasSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },

  shapes: [shapeSchema]
}, { timestamps: true });

const Canvas = mongoose.model("Canvas", canvasSchema);

export default Canvas;