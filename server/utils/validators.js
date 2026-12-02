const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

function isValidObjectId(id) {
  return Boolean(id && mongoose.Types.ObjectId.isValid(id));
}

function assertObjectId(id, label = 'ID') {
  if (!isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
}

function sanitizeStringArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return [...new Set(value.map((v) => String(v).trim()).filter(Boolean))];
  }
  if (typeof value === 'string') {
    return [...new Set(value.split(',').map((v) => v.trim()).filter(Boolean))];
  }
  return [];
}

module.exports = {
  isValidObjectId,
  assertObjectId,
  sanitizeStringArray,
};
