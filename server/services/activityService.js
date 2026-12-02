const Activity = require('../models/Activity');

async function recordActivity({ project, issue = null, actor, action, summary, metadata = {} }) {
  return Activity.create({
    project,
    issue,
    actor,
    action,
    summary,
    metadata,
  });
}

module.exports = { recordActivity };
