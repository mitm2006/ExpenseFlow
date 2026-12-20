import { asyncHandler } from '../utils/asyncHandler.js';
import { updateUserProfile } from '../services/auth.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user.toJSON() },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.userId, req.body);
  res.status(200).json({
    success: true,
    data: { user },
  });
});
