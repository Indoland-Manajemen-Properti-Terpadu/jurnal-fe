# notifications

The header bell lists the signed-in user's notifications and unread count from `/v1/notifications`. Socket.IO receives `notification:new` and `notification:unread-count` using the current access token, then REST resynchronizes after reconnect. Selecting an item marks it read and opens its in-app link. Sound preference is local to the browser.
