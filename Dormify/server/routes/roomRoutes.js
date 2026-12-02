import express from 'express';
import {
  getRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  assignResident,
  unassignResident,
  moveResident,
  addBedToRoom,
  deleteBedFromRoom,
  updateBedInRoom
} from '../controllers/roomController.js';
import { protect, authorize, blockPendingResident } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  roomParamSchema,
  createRoomSchema,
  updateRoomSchema,
  assignResidentSchema,
  unassignResidentSchema,
  moveResidentSchema
} from '../validation/roomValidation.js';

const router = express.Router();

router.use(protect, blockPendingResident);

router.get('/', getRooms);
router.get('/:id', validate(roomParamSchema), getRoomById);

router.post('/', authorize('admin'), validate(createRoomSchema), createRoom);
router.post('/move', authorize('admin'), validate(moveResidentSchema), moveResident);
router.put('/:id', authorize('admin'), validate(updateRoomSchema), updateRoom);
router.delete('/:id', authorize('admin'), validate(roomParamSchema), deleteRoom);

router.post('/:id/assign', authorize('admin'), validate(assignResidentSchema), assignResident);
router.post('/:id/unassign', authorize('admin'), validate(unassignResidentSchema), unassignResident);
router.post('/:id/beds', authorize('admin'), addBedToRoom);
router.put('/:id/beds/:bedNumber', authorize('admin'), updateBedInRoom);
router.delete('/:id/beds/:bedNumber', authorize('admin'), deleteBedFromRoom);

export default router;
