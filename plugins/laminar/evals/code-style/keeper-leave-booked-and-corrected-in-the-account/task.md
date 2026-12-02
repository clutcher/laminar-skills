Keepers of this zoo now book their days off through the leave planner, and the head keeper can correct a leave account:

- A keeper books days off in the keeper app. The request carries the first day off and the number of days, a whole number of at least 1, and the first day may lie at most 60 days ahead. The days are taken from the keeper's leave account of the year of the first day. A booking that needs more days than remain is rejected with a reason the app can show.
- The rota planner books days off for a keeper too, with a message that carries the keeper, the first day off and the number of days. It is handled the same way, under the same rules.
- The head keeper corrects a leave account of a keeper and a year. The request carries a number of days, which adds days where it is positive and removes days where it is negative, and the reason of the correction. A correction of 0 days is rejected, and so is a correction that would leave fewer than 0 days in the account.
- Write the tests you consider right.
