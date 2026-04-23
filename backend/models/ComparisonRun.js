const mongoose = require('mongoose');

const DifferenceSchema = new mongoose.Schema({
  elementId: String,
  issueType: String,
  expected: mongoose.Schema.Types.Mixed,
  actual: mongoose.Schema.Types.Mixed,
  severity: { type: String, enum: ['error', 'warning', 'info'] },
  ruleViolation: String
});

const ComparisonRunSchema = new mongoose.Schema({
  figmaUrl: String,
  webUrl: String,
  createdAt: { type: Date, default: Date.now },
  differences: [DifferenceSchema],
  figmaData: mongoose.Schema.Types.Mixed,
  webData: mongoose.Schema.Types.Mixed,
  matchedPairs: mongoose.Schema.Types.Mixed,
  status: { type: String, enum: ['pending', 'processing', 'completed', 'failed'], default: 'pending' }
});

module.exports = mongoose.model('ComparisonRun', ComparisonRunSchema);
