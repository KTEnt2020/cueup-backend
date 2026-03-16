/**
 * Messages Routes
 * Chat between customers and barbers
 */

const express = require('express');
const { Message, User, Appointment } = require('../models');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/messages/:userId
 * Get conversation with user
 */
router.get('/:userId', authenticate, async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const messages = await Message.findAll({
      where: {
        [require('sequelize').Op.or]: [
          { senderId: req.user.id, recipientId: userId },
          { senderId: userId, recipientId: req.user.id }
        ]
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName', 'profileImage'] },
        { model: User, as: 'recipient', attributes: ['id', 'firstName', 'lastName', 'profileImage'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      status: 200,
      data: messages.reverse()
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/messages
 * Send message
 */
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { recipientId, appointmentId, content, mediaUrl, mediaType } = req.body;

    if (!recipientId || !content) {
      return res.status(400).json({
        status: 400,
        message: 'Recipient and content required'
      });
    }

    const message = await Message.create({
      senderId: req.user.id,
      recipientId,
      appointmentId,
      content,
      mediaUrl,
      mediaType
    });

    await message.reload({
      include: [
        { model: User, as: 'sender' },
        { model: User, as: 'recipient' }
      ]
    });

    res.status(201).json({
      status: 201,
      message: 'Message sent',
      data: message
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/messages/:messageId/read
 * Mark message as read
 */
router.put('/:messageId/read', authenticate, async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const message = await Message.findByPk(messageId);

    if (!message || message.recipientId !== req.user.id) {
      return res.status(403).json({ status: 403, message: 'Forbidden' });
    }

    await message.update({ readAt: new Date() });

    res.json({
      status: 200,
      message: 'Message marked as read',
      data: message
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/barbers/:barberId/queue-message
 * Barber sends message to queue (customers with today's appointments)
 */
router.post('/:barberId/queue-message', authenticate, async (req, res, next) => {
  try {
    const { barberId } = req.params;
    const { message: messageText } = req.body;

    if (!messageText) {
      return res.status(400).json({
        status: 400,
        message: 'Message text is required'
      });
    }

    // Verify barber ownership
    const { Barber } = require('../models');
    const barber = await Barber.findByPk(barberId);

    if (!barber || barber.userId !== req.user.id) {
      return res.status(403).json({ status: 403, message: 'Forbidden' });
    }

    // Create queue message
    const queueMessage = await Message.create({
      senderId: req.user.id,
      recipientId: barberId, // Store as a marker for queue message
      content: messageText,
      mediaType: 'queue_message',
      createdAt: new Date()
    });

    res.status(201).json({
      status: 201,
      message: 'Queue message sent',
      data: queueMessage
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/barbers/:barberId/queue-message
 * Get latest queue message from barber
 */
router.get('/:barberId/queue-message', async (req, res, next) => {
  try {
    const { barberId } = req.params;

    const message = await Message.findOne({
      where: {
        recipientId: barberId,
        mediaType: 'queue_message'
      },
      order: [['createdAt', 'DESC']],
      include: [
        { model: User, as: 'sender', attributes: ['id', 'firstName', 'lastName'] }
      ]
    });

    res.json({
      status: 200,
      data: message
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
