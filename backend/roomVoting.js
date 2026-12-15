function getUnreadyMembers(members) {
  return members.filter((member) => !member.isReady);
}

function areAllMembersReady(members) {
  return members.length > 0 && members.every((member) => member.isReady);
}

function areAllVotesSubmitted(members) {
  return members.length > 0 && members.every((member) => member.voteStatus !== 'pending');
}

function getUpdatedVoteCount(currentCount, previousChoice, nextChoice) {
  const previousYes = previousChoice === 'yes' ? 1 : 0;
  const nextYes = nextChoice === 'yes' ? 1 : 0;
  return Math.max(0, currentCount - previousYes + nextYes);
}

function isDeadlineReached(deadlineAt, now = new Date()) {
  const deadline = new Date(deadlineAt).getTime();
  return Number.isFinite(deadline) && deadline <= now.getTime();
}

function finalizeExpiredVoting(room, now = new Date()) {
  if (room.votingStatus !== 'voting' || !isDeadlineReached(room.deadlineAt, now)) {
    return false;
  }

  for (const member of room.members) {
    if (member.voteStatus === 'pending') {
      member.voteStatus = 'abstained';
    }
  }

  room.votingStatus = 'completed';
  room.votingCompletedAt = now;
  room.status = 'official';
  room.endedAt = now;
  return true;
}

function completeVotingIfEveryoneSubmitted(room, now = new Date()) {
  if (
    room.votingStatus !== 'voting' ||
    !room.members.length ||
    !room.members.every((member) => member.voteStatus === 'submitted')
  ) {
    return false;
  }

  room.votingStatus = 'completed';
  room.votingCompletedAt = now;
  return true;
}

module.exports = {
  areAllMembersReady,
  areAllVotesSubmitted,
  completeVotingIfEveryoneSubmitted,
  finalizeExpiredVoting,
  getUpdatedVoteCount,
  getUnreadyMembers,
  isDeadlineReached,
};
