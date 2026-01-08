import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema(
  {
    imdbId: { type: String, trim: true, index: true },
    title: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: '' },
    rating: { type: Number, min: 0, max: 10, default: null, index: true },
    releaseDate: { type: Date, default: null, index: true },
    duration: { type: Number, default: null, index: true }, // minutes
    posterUrl: { type: String, default: '' },
    genres: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

// For search by name/description
movieSchema.index({ title: 'text', description: 'text' });

export const Movie = mongoose.model('Movie', movieSchema);
