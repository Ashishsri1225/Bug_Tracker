const Notification = require('../models/Notification');

async function createNotification({ recipient, actor, project, issue = null, type, message }) {
  if (!recipient || !actor || recipient.toString() === actor.toString()) {
    return null;
  }
  return Notification.create({
    recipient,
    actor,
    project,
    issue,
    type,
    message,
  });
}

module.exports = { createNotification };
