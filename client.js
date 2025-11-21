// Simple text wrap and speech bubble drawing
function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3); // cap lines
}

function drawSpeechBubble(x, y, text, zoom) {
  const pad = 6 / zoom;
  const maxWidth = 180 / zoom;
  ctx.font = `${13/zoom}px system-ui, Arial`;
  const lines = wrapText(ctx, text, maxWidth);
  const lineHeight = 16 / zoom;
  const width = Math.min(maxWidth, Math.max(...lines.map(l => ctx.measureText(l).width), 40/zoom));
  const height = lines.length * lineHeight + pad*2;
  const rx = x - width/2 - pad;
  const ry = y - height - 12/zoom;

  // Bubble box
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 1.5 / zoom;
  roundedRect(ctx, rx, ry, width + pad*2, height, 8/zoom);
  ctx.fill();
  ctx.stroke();
  // Tail
  ctx.beginPath();
  ctx.moveTo(x - 6/zoom, y - 12/zoom);
  ctx.lineTo(x + 0, y - 4/zoom);
  ctx.lineTo(x + 6/zoom, y - 12/zoom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Text
  ctx.fillStyle = '#111';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, ry + pad + lineHeight/2 + i*lineHeight);
  }
  ctx.restore();
}

// התחברות ל‑Socket.IO בנתיב המותאם אישית שתואם לשרת
const socket = io({ path: '/game-io' });

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimapContainer = document.getElementById('minimapContainer');
const minimap = document.getElementById('minimap');
const minimapCtx = minimap ? minimap.getContext('2d') : null;
const minimapToggleBtn = document.getElementById('minimapToggle');
const soundToggleBtn = document.getElementById('soundToggle');
// Login elements
const loginOverlay = document.getElementById('loginOverlay');
const loginUsernameInput = document.getElementById('loginUsername');
const loginPasswordInput = document.getElementById('loginPassword');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const loginErrorEl = document.getElementById('loginError');
const statusEl = document.getElementById('status');
const onlineEl = document.getElementById('online');
const nameInput = document.getElementById('name');
const logoutBtn = document.getElementById('logoutBtn');
const chatEl = document.getElementById('chat');
const chatToggleBtn = document.getElementById('chatToggle');
const messagesEl = document.getElementById('messages');
const emojiBtn = document.getElementById('emojiBtn');
const emojiPanel = document.getElementById('emojiPanel');
const quickChatBtn = document.getElementById('quickChatBtn');
const quickChatPanel = document.getElementById('quickChatPanel');
const bagBtn = document.getElementById('bagBtn');
const bagPanel = document.getElementById('bagPanel');
const friendsBtn = document.getElementById('friendsBtn');
const friendsPanel = document.getElementById('friendsPanel');
const closeFriends = document.getElementById('closeFriends');
const friendsList = document.getElementById('friendsList');
const requestsList = document.getElementById('requestsList');
const shopBtn = document.getElementById('shopBtn');
const shopPanel = document.getElementById('shopPanel');
const spinWheelBtn = document.getElementById('spinWheelBtn');
const gameBtn = document.getElementById('gameBtn');
const gamePanel = document.getElementById('gamePanel');
const gameCanvas = document.getElementById('gameCanvas');
const gameCtx = gameCanvas ? gameCanvas.getContext('2d') : null;
const spinWheelPanel = document.getElementById('spinWheelPanel');
const profilePanel = document.getElementById('profilePanel');
const closeProfile = document.getElementById('closeProfile');
const profileAvatar = document.getElementById('profileAvatar');
const profileName = document.getElementById('profileName');
const profileLevel = document.getElementById('profileLevel');
const profileStatus = document.getElementById('profileStatus');
const profileStatusInput = document.getElementById('profileStatusInput');
const editStatusBtn = document.getElementById('editStatusBtn');
const profileWall = document.getElementById('profileWall');
const wallPostInput = document.getElementById('wallPostInput');
const wallPostBtn = document.getElementById('wallPostBtn');
const profileFriendsSection = document.getElementById('profileFriendsSection');
const sendFriendRequestBtn = document.getElementById('sendFriendRequestBtn');
const friendRequestStatus = document.getElementById('friendRequestStatus');
const languageToggleLogin = document.getElementById('languageToggleLogin');
const languageToggleBtn = document.getElementById('languageToggle');
const sendTradeRequestBtn = document.getElementById('sendTradeRequestBtn');
const tradePanel = document.getElementById('tradePanel');
const closeTradePanelBtn = document.getElementById('closeTradePanel');
const tradeMyItems = document.getElementById('tradeMyItems');
const tradePartnerItems = document.getElementById('tradePartnerItems');
const tradePartnerLabel = document.getElementById('tradePartnerLabel');
const tradeAddItemBtn = document.getElementById('tradeAddItemBtn');
const tradeBagHint = document.getElementById('tradeBagHint');
const tradeConfirmBtn = document.getElementById('tradeConfirmBtn');
const tradeCancelBtn = document.getElementById('tradeCancelBtn');
const tradeMyStatus = document.getElementById('tradeMyStatus');
const tradePartnerStatus = document.getElementById('tradePartnerStatus');
const tradeCompletionMessage = document.getElementById('tradeCompletionMessage');
const tradeInvite = document.getElementById('tradeInvite');
const tradeInviteText = document.getElementById('tradeInviteText');
const tradeInviteAccept = document.getElementById('tradeInviteAccept');
const tradeInviteReject = document.getElementById('tradeInviteReject');
const scoreDisplay = document.getElementById('scoreDisplay');
const leaderboardBtn = document.getElementById('leaderboardBtn');
const leaderboardPanel = document.getElementById('leaderboardPanel');
const leaderboardList = document.getElementById('leaderboardList');
const closeLeaderboard = document.getElementById('closeLeaderboard');
const adminBtn = document.getElementById('adminBtn');
const adminPanel = document.getElementById('adminPanel');
const closeAdmin = document.getElementById('closeAdmin');
const adminStats = document.getElementById('adminStats');
const adminPlayers = document.getElementById('adminPlayers');
const adminUsers = document.getElementById('adminUsers');

const TRANSLATIONS = {
  he: {
    languageToggleLabel: 'English',
    loginTitle: 'כניסה למשחק',
    usernameLabel: 'שם משתמש',
    usernamePlaceholder: 'שם משתמש',
    passwordLabel: 'סיסמה',
    passwordPlaceholder: 'סיסמה',
    loginButton: 'התחברות',
    registerButton: 'הרשמה',
    loginErrorMissing: 'נא למלא שם משתמש וסיסמה',
    loginErrorExists: 'שם המשתמש כבר קיים',
    loginErrorInvalid: 'שם משתמש או סיסמה שגויים',
    loginErrorGeneric: 'שגיאה בהתחברות',
    registerErrorGeneric: 'שגיאה בהרשמה',
    namePlaceholder: 'שם שחקן',
    statusConnecting: 'מתחבר...',
    statusConnected: 'מחובר',
    statusDisconnected: 'מנותק',
    onlineCount: 'מחוברים: {count}',
    coinsDisplay: 'מטבעות: {coins}',
    leaderboardTitle: '🏆 לוח תוצאות',
    adminPanelTitle: 'פאנל מנהלים',
    adminServerStatus: 'מצב שרת',
    adminConnectedPlayers: 'שחקנים מחוברים',
    adminRegisteredUsers: 'כל המשתמשים הרשומים',
    adminUsersLoading: 'טוען רשימת משתמשים...',
    adminCollectiblesLabel: 'אוספים במפה',
    adminRoomSizeLabel: 'גודל חדר',
    adminMeLabel: 'את/ה',
    adminAdd50Label: '+50 🪙 לעצמי',
    adminAdd500Label: '+500 🪙 לעצמי',
    adminNoPlayers: 'אין שחקנים מחוברים כרגע.',
    adminStarTooltip: 'לבוש כוכב מנהל (כוכב שיופיע לכולם)',
    adminGhostOnTooltip: 'הופיע (צא ממצב רוח רפאים)',
    adminGhostOffTooltip: 'העלם לגמרי (רוח רפאים - לא נראה לאף אחד)',
    adminInvisibleTooltip: 'הפוך לבלתי נראה לשחקנים רגילים',
    adminMuteTooltip: 'השתק ל-10 דקות (מונע צ׳אט)',
    adminMuteRemaining: 'הסר מיוט (נותרו {time})',
    adminAddCoinsTooltip: 'הוסף מטבעות לשחקן',
    adminCustomAmount: 'הזן סכום...',
    adminPromptAddCoins: 'כמה מטבעות להוסיף ל-{name}?',
    adminInvalidAmount: 'אנא הכנס מספר חיובי',
    logoutButton: 'התנתקות',
    soundToggleTitle: 'הפעל / כבה צלילים',
    minimapToggle: 'מפה',
    minimapOpen: 'פתח מפה',
    minimapSmall: 'מפה קטנה',
    minimapLarge: 'מפה גדולה',
    chatToggle: 'הצג היסטוריה',
    chatToggleClose: 'סגור היסטוריה',
    emojiTitle: 'אמוג׳ים',
    quickChatTitle: 'צ׳אט מובנה',
    bagButtonTitle: 'תיק / סל חפצים',
    friendsButtonTitle: 'חברים',
    shopButtonTitle: 'חנות',
    spinButtonTitle: 'גלגל מזל',
    gameButtonTitle: 'מיני משחק אוברבורד',
    chatPlaceholder: 'כתוב הודעה...',
    chatSend: 'שלח',
    friendsPanelTitle: '👥 חברים',
    friendsTabFriends: 'חברים',
    friendsTabRequests: 'בקשות חברות',
    friendsEmpty: 'אין חברים',
    requestsEmpty: 'אין בקשות חברות',
    requestAwaiting: 'ממתין לאישור...',
    playerOnlineLabel: 'מחובר',
    playerOfflineLabel: 'לא מחובר',
    removeFriend: 'הסר חבר',
    teleportToFriend: 'השתגר אליו',
    profileLevelLabel: 'רמה {level}',
    profileStatusTitle: 'סטטוס',
    profileStatusEmpty: 'אין סטטוס',
    profileStatusPlaceholder: 'כתוב סטטוס...',
    editStatusButton: 'ערוך סטטוס',
    addStatusButton: 'הוסף סטטוס',
    saveButton: 'שמור',
    sendFriendRequest: 'שלח בקשת חברות',
    sendTradeRequest: 'שלח הצעת החלפה',
    profileWallTitle: 'קיר פרופיל',
    wallPostPlaceholder: 'כתוב הודעה בקיר...',
    wallPostButton: 'פרסם',
    wallEmpty: 'אין הודעות בקיר',
    deleteWallPost: 'מחק תגובה',
    confirmDeleteWallPost: 'האם אתה בטוח שברצונך למחוק את התגובה הזו?',
    gamePanelTitle: '🎮 מיני משחק אוברבורד',
    gameScoreLabel: 'מטבעות:',
    gameDistanceLabel: 'מרחק:',
    gameJumpButton: 'קפוץ (Space)',
    gameEndButton: 'סיום משחק',
    gameResultTitle: '🎉 מזל טוב!',
    gameResultCoinsPrefix: 'קיבלת',
    gameResultCoinsSuffix: 'מטבעות',
    closeButton: 'סגור',
    tradePanelTitle: '🔄 החלפה',
    tradeMyItemsTitle: 'הפריטים שלי',
    tradePartnerItemsTitle: 'הפריטים של',
    tradeAddItemButton: 'הוסף פריט מהתיק',
    tradeMyStatusLabel: 'אני',
    tradePartnerStatusLabel: 'שותף',
    tradeConfirmButton: 'אשר החלפה',
    tradeCancelButton: 'בטל',
    tradeInviteMessage: 'שחקן רוצה להחליף איתך',
    tradeStatusReady: 'מוכן',
    tradeStatusWaiting: 'ממתין',
    tradeCompletionMessage: 'החלפה אושרה! ניתן לסגור את החלון עם ✕',
    tradeBagHint: 'בחר פריט מהתיק כדי להוסיף להחלפה',
    tradeBagOnlyShop: 'ניתן להחליף רק פריטים שנמצאים בתיק החנות שלך',
    tradeInventoryOnly: 'ניתן להוסיף רק פריטים שנמצאים בתיק שלך.',
    tradeMustUnequip: 'עליך להוריד את הפריט לפני החלפה.',
    tradeNoItems: 'אין פריטים',
    tradeNoActive: 'אין החלפה פעילה כרגע.',
    tradeInviteText: '{name} רוצה לבצע החלפה איתך',
    tradeStarted: 'התחלתם החלפה עם {name}',
    tradeCancelled: 'ההחלפה בוטלה.',
    tradePartnerRejected: '{name} דחה את ההחלפה.',
    tradeCompleted: 'ההחלפה עם {name} הושלמה!',
    tradeInviteSent: 'שלחת הצעת החלפה אל {name}',
    tradeAlreadyActive: 'כבר יש לך החלפה פעילה כרגע.',
    tradePartnerOffline: 'השחקן אינו מחובר.',
    itemRemoved: 'הורדת: {item}',
    itemEquipped: 'לבשת: {item}',
    itemEquippedHand: 'לבשת על היד: {item}',
    tradeActiveButton: 'החלפה פעילה',
    tradeApprovedNotice: 'החלפה אושרה! ניתן לסגור את החלון עם ✕',
    tradeBagOnlyInventory: 'ניתן להוסיף רק פריטים שנמצאים בתיק שלך.',
    friendRequestSent: 'בקשת החברות נשלחה ✅',
    friendStatusFriend: '✓ חבר',
    friendStatusSent: 'בקשה נשלחה',
    friendStatusPending: 'ממתין לאישור',
    friendOfflineMessage: 'החבר לא מחובר',
    friendTeleportMessage: 'השתגרת אל {name}',
    shopTitle: 'חנות חפצים',
    shopTabAll: 'הכל',
    shopTabShirts: 'חולצות',
    shopTabPants: 'מכנסיים',
    shopTabHair: 'שיער',
    shopTabAccessories: 'אביזרים',
    bagTitle: 'תיק — פריטי התחלה',
    bagTabAll: 'הכל',
    bagTabShirts: 'חולצות',
    bagTabPants: 'מכנסיים',
    bagTabHair: 'שיער',
    bagTabAccessories: 'אביזרים',
    shopOwnedLabel: 'נקנה',
    shopPrice: '{cost} 🪙',
    shopNotEnoughCoins: 'אין לך מספיק מטבעות!',
    spinWheelTitle: '🎰 גלגל מזל',
    spinButtonText: 'סובב את הגלגל',
    spinHint: 'לחץ על הכפתור כדי לסובב את הגלגל',
    spinSpinning: 'מסובב...',
    spinErrorUnavailable: 'לא ניתן לסובב כרגע',
    spinErrorGeneric: 'שגיאה - נסה שוב',
    spinWinMessage: '🎉 זכית ב-{prize} מטבעות! 🪙',
    spinTotalCoins: 'סה"כ: {coins} מטבעות',
    spinCounterLoading: 'Spins זמינים: טוען...',
    spinAdminLabel: 'מנהל - ספינים ללא הגבלה ♾️',
    spinCounterStatus: 'ספינים זמינים: {remaining}/3 (השתמשת: {used}/3)',
    spinCounterLoadingFull: 'ספינים זמינים: 3/3 (טוען...)',
    spinCooldownLabel: '⏳ השהיה: {time} עד 3 ספינים חדשים',
    leaderboardEmpty: 'אין תוצאות עדיין',
    quickChatTitle: 'צ׳אט מובנה',
    statusMuted: 'הצ׳אט נוטרל',
    speedhackDetected: 'נחשף שימוש ב-speedhack. החיבור נותק.',
    adminCoinsGranted: 'קיבלת {amount} מטבעות ממנהל ({name}).',
    adminGiftTitle: 'מזל טוב!',
    adminGiftMessage: 'מזל טוב! קיבלת {amount} מטבעות ממנהל.',
    adminGiftHint: 'מנהל ({name}) שלח לך את המתנה הזאת. אפשר להשתמש במטבעות בחנות כדי לקנות חפצים מיוחדים.',
    genericAdmin: 'מנהל',
    genericPlayer: 'שחקן',
    genericFriend: 'החבר',
    emojiTitle: 'אמוג׳ים'
    ,
    adminAccessOnly: 'רק מנהלים מורשים יכולים לפתוח את פאנל המנהלים.'
  },
  en: {
    languageToggleLabel: 'עברית',
    loginTitle: 'Game Login',
    usernameLabel: 'Username',
    usernamePlaceholder: 'Username',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Password',
    loginButton: 'Sign In',
    registerButton: 'Register',
    loginErrorMissing: 'Please fill username and password',
    loginErrorExists: 'Username already exists',
    loginErrorInvalid: 'Invalid username or password',
    loginErrorGeneric: 'Unable to sign in',
    registerErrorGeneric: 'Unable to register',
    namePlaceholder: 'Player name',
    statusConnecting: 'Connecting...',
    statusConnected: 'Connected',
    statusDisconnected: 'Disconnected',
    onlineCount: 'Online: {count}',
    coinsDisplay: 'Coins: {coins}',
    leaderboardTitle: '🏆 Leaderboard',
    adminPanelTitle: 'Admin Panel',
    adminServerStatus: 'Server status',
    adminConnectedPlayers: 'Connected players',
    adminRegisteredUsers: 'Registered users',
    adminUsersLoading: 'Loading users...',
    adminCollectiblesLabel: 'Collectibles on map',
    adminRoomSizeLabel: 'Room size',
    adminMeLabel: 'You',
    adminAdd50Label: '+50 🪙 to me',
    adminAdd500Label: '+500 🪙 to me',
    adminNoPlayers: 'No players online right now.',
    adminStarTooltip: 'Toggle admin star (visible to everyone)',
    adminGhostOnTooltip: 'Show (exit ghost mode)',
    adminGhostOffTooltip: 'Disappear completely (ghost mode)',
    adminInvisibleTooltip: 'Become invisible to regular players',
    adminMuteTooltip: 'Mute for 10 minutes (blocks chat)',
    adminMuteRemaining: 'Unmute (remaining {time})',
    adminAddCoinsTooltip: 'Add coins to player',
    adminCustomAmount: 'Enter amount...',
    adminPromptAddCoins: 'How many coins to add to {name}?',
    adminInvalidAmount: 'Please enter a positive number',
    logoutButton: 'Log out',
    soundToggleTitle: 'Toggle sound',
    minimapToggle: 'Map',
    minimapOpen: 'Open map',
    minimapSmall: 'Small map',
    minimapLarge: 'Large map',
    chatToggle: 'Show history',
    chatToggleClose: 'Hide history',
    emojiTitle: 'Emoji',
    quickChatTitle: 'Quick chat',
    bagButtonTitle: 'Bag / Inventory',
    friendsButtonTitle: 'Friends',
    shopButtonTitle: 'Shop',
    spinButtonTitle: 'Spin Wheel',
    gameButtonTitle: 'Overboard mini-game',
    chatPlaceholder: 'Type a message...',
    chatSend: 'Send',
    friendsPanelTitle: '👥 Friends',
    friendsTabFriends: 'Friends',
    friendsTabRequests: 'Requests',
    friendsEmpty: 'No friends yet',
    requestsEmpty: 'No friend requests',
    requestAwaiting: 'Waiting for approval...',
    playerOnlineLabel: 'Online',
    playerOfflineLabel: 'Offline',
    removeFriend: 'Remove friend',
    teleportToFriend: 'Teleport',
    profileLevelLabel: 'Level {level}',
    profileStatusTitle: 'Status',
    profileStatusEmpty: 'No status',
    profileStatusPlaceholder: 'Write a status...',
    editStatusButton: 'Edit status',
    addStatusButton: 'Add status',
    saveButton: 'Save',
    sendFriendRequest: 'Send friend request',
    sendTradeRequest: 'Send trade offer',
    tradeActiveButton: 'Active trade',
    profileWallTitle: 'Profile wall',
    wallPostPlaceholder: 'Write on the wall...',
    wallPostButton: 'Post',
    wallEmpty: 'No wall posts yet',
    deleteWallPost: 'Delete post',
    confirmDeleteWallPost: 'Delete this post?',
    gamePanelTitle: '🎮 Overboard Mini-Game',
    gameScoreLabel: 'Coins:',
    gameDistanceLabel: 'Distance:',
    gameJumpButton: 'Jump (Space)',
    gameEndButton: 'End Game',
    gameResultTitle: '🎉 Congratulations!',
    gameResultCoinsPrefix: 'You collected',
    gameResultCoinsSuffix: 'coins',
    closeButton: 'Close',
    tradePanelTitle: '🔄 Trade',
    tradeMyItemsTitle: 'My items',
    tradePartnerItemsTitle: 'Items of',
    tradeAddItemButton: 'Add item from bag',
    tradeMyStatusLabel: 'Me',
    tradePartnerStatusLabel: 'Partner',
    tradeConfirmButton: 'Confirm trade',
    tradeCancelButton: 'Cancel',
    tradeInviteMessage: 'A player wants to trade with you',
    tradeStatusReady: 'Ready',
    tradeStatusWaiting: 'Waiting',
    tradeCompletionMessage: 'Trade approved! You can close the window with ✕',
    tradeBagHint: 'Choose an item from the bag to add',
    tradeBagOnlyShop: 'You can only trade items from your shop inventory.',
    tradeInventoryOnly: 'You can only add items that are in your bag.',
    tradeMustUnequip: 'Remove the item before trading.',
    tradeNoItems: 'No items',
    tradeNoActive: 'No active trade.',
    tradeInviteText: '{name} wants to trade with you',
    tradeStarted: 'Trade started with {name}',
    tradeCancelled: 'Trade has been cancelled.',
    tradePartnerRejected: '{name} declined the trade.',
    tradeCompleted: 'Trade with {name} completed!',
    tradeInviteSent: 'You sent a trade request to {name}',
    tradeAlreadyActive: 'You already have an active trade.',
    tradePartnerOffline: 'That player is not online.',
    itemRemoved: 'Removed: {item}',
    itemEquipped: 'Equipped: {item}',
    itemEquippedHand: 'Equipped on hand: {item}',
    tradeActiveButton: 'Active trade',
    tradeApprovedNotice: 'Trade approved! You can close the window with ✕',
    tradeBagOnlyInventory: 'You can only add items that are in your bag.',
    friendRequestSent: 'Friend request sent ✅',
    friendStatusFriend: '✓ Friend',
    friendStatusSent: 'Request sent',
    friendStatusPending: 'Pending',
    friendOfflineMessage: 'The friend is offline',
    friendTeleportMessage: 'Teleported to {name}',
    shopTitle: 'Item Shop',
    shopTabAll: 'All',
    shopTabShirts: 'Shirts',
    shopTabPants: 'Pants',
    shopTabHair: 'Hair',
    shopTabAccessories: 'Accessories',
    bagTitle: 'Bag — Starter Items',
    bagTabAll: 'All',
    bagTabShirts: 'Shirts',
    bagTabPants: 'Pants',
    bagTabHair: 'Hair',
    bagTabAccessories: 'Accessories',
    shopOwnedLabel: 'Owned',
    shopPrice: '{cost} 🪙',
    shopNotEnoughCoins: 'Not enough coins!',
    spinWheelTitle: '🎰 Spin Wheel',
    spinButtonText: 'Spin the wheel',
    spinHint: 'Press the button to spin the wheel',
    spinSpinning: 'Spinning...',
    spinErrorUnavailable: 'Cannot spin right now',
    spinErrorGeneric: 'Error - try again',
    spinWinMessage: '🎉 You won {prize} coins! 🪙',
    spinTotalCoins: 'Total: {coins} coins',
    spinCounterLoading: 'Spins available: loading...',
    spinAdminLabel: 'Admin — unlimited spins ♾️',
    spinCounterStatus: 'Spins available: {remaining}/3 (used: {used}/3)',
    spinCounterLoadingFull: 'Spins available: 3/3 (loading...)',
    spinCooldownLabel: '⏳ Cooldown: {time} until spins reset',
    leaderboardEmpty: 'No results yet',
    quickChatTitle: 'Quick chat',
    statusMuted: 'Chat muted',
    speedhackDetected: 'Speedhack detected. Connection closed.',
    adminCoinsGranted: 'You received {amount} coins from an admin ({name}).',
    adminGiftTitle: 'Congratulations!',
    adminGiftMessage: 'Nice! You received {amount} coins from an admin.',
    adminGiftHint: 'Admin ({name}) sent you this gift. Spend the coins in the shop to get rare items.',
    genericAdmin: 'Admin',
    genericPlayer: 'player',
    genericFriend: 'your friend',
    emojiTitle: 'Emoji',
    adminAccessOnly: 'Only admins can open the admin panel.'
  }
};

const ITEM_NAME_MAP = {
  he: {
    Apple: 'תפוח',
    StarterShirt: 'חולצת התחלה',
    StarterPants: 'מכנס התחלה',
    StarterHat: 'כובע התחלה',
    SwordOfFire: 'חרב אש',
    GoldShield: 'מגן זהב',
    DiamondHelmet: 'קסדת יהלום',
    MagicCape: 'גלימת קסם',
    RoyalHat: 'כובע מלכותי נדיר',
    GalaxyShirt: 'חולצת גלקסיה נדירה',
    ForestShirt: 'חולצת יער קסומה',
    ShadowPants: 'מכנסי צללים נדירים',
    SkyPants: 'מכנסי שמיים',
    HairShortBrown: 'שיער קצר חום',
    HairLongBrown: 'שיער ארוך חלק',
    HairSpikyBlue: 'שיער קוצים כחול',
    SpiderManMask: 'מסיכת ספיידרמן',
    BirthdayCrown: 'כתר יום הולדת מהבהב',
    NinjaMask: 'מסכת נינג׳ה מגניבה'
  },
  en: {
    Apple: 'Apple',
    StarterShirt: 'Starter Shirt',
    StarterPants: 'Starter Pants',
    StarterHat: 'Starter Hat',
    SwordOfFire: 'Fire Sword',
    GoldShield: 'Golden Shield',
    DiamondHelmet: 'Diamond Helmet',
    MagicCape: 'Magic Cape',
    RoyalHat: 'Royal Hat',
    GalaxyShirt: 'Galaxy Shirt',
    ForestShirt: 'Enchanted Forest Shirt',
    ShadowPants: 'Shadow Pants',
    SkyPants: 'Sky Pants',
    HairShortBrown: 'Short Brown Hair',
    HairLongBrown: 'Long Straight Hair',
    HairSpikyBlue: 'Spiky Blue Hair',
    SpiderManMask: 'Spider-Man Mask',
    BirthdayCrown: 'Flashing Birthday Crown',
    NinjaMask: 'Cool Ninja Mask'
  }
};

const QUICK_CHAT_PRESETS = {
  he: ['היי', 'שלום', 'מה נשמע', 'מה קורה', 'הצ׳אט נוטרל', 'אין צ׳אט', 'תודה', 'בבקשה', 'סליחה', 'כן', 'לא', 'אוקיי', 'מעולה', 'כיף', 'נהדר'],
  en: ['Hey', 'Hello', 'How are you?', 'What’s up?', 'Chat muted', 'No chat', 'Thanks', 'Please', 'Sorry', 'Yes', 'No', 'Okay', 'Great', 'Fun', 'Awesome']
};

const LANGUAGE_FALLBACK = 'he';
let currentLanguage = localStorage.getItem('gameLanguage') && TRANSLATIONS[localStorage.getItem('gameLanguage')] ? localStorage.getItem('gameLanguage') : LANGUAGE_FALLBACK;
let quickChatMessages = QUICK_CHAT_PRESETS[currentLanguage] || QUICK_CHAT_PRESETS[LANGUAGE_FALLBACK];
let currentStatusKey = 'statusConnecting';
let lastOnlineCount = 0;
let lastLoginErrorMessage = '';

function t(key, vars = {}) {
  const langPack = TRANSLATIONS[currentLanguage] || TRANSLATIONS[LANGUAGE_FALLBACK];
  const fallbackPack = TRANSLATIONS[LANGUAGE_FALLBACK] || {};
  let template = (langPack && langPack[key]) ?? fallbackPack[key] ?? key;
  Object.keys(vars).forEach((token) => {
    template = template.replace(new RegExp(`{${token}}`, 'g'), vars[token]);
  });
  return template;
}

function getItemDisplayName(itemId, fallbackName) {
  const langMap = ITEM_NAME_MAP[currentLanguage] || {};
  const fallbackMap = ITEM_NAME_MAP[LANGUAGE_FALLBACK] || {};
  return langMap[itemId] || fallbackMap[itemId] || fallbackName || itemId;
}

function setStatusText(key) {
  currentStatusKey = key;
  if (statusEl) statusEl.textContent = t(key);
}

function updateOnlineCount(count) {
  lastOnlineCount = count;
  if (onlineEl) onlineEl.textContent = t('onlineCount', { count });
}

function applyTranslations() {
  document.documentElement.lang = currentLanguage === 'en' ? 'en' : 'he';
  if (document.body) {
    document.body.dir = currentLanguage === 'en' ? 'ltr' : 'rtl';
  }
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(key);
    }
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.title = t(key);
  });
  if (languageToggleLogin) languageToggleLogin.textContent = t('languageToggleLabel');
  if (languageToggleBtn) languageToggleBtn.textContent = t('languageToggleLabel');
}

function refreshPanelsForLanguage() {
  if (friendsPanel && friendsPanel.classList.contains('open')) renderFriendsPanel();
  if (bagPanel && bagPanel.classList.contains('open')) renderBagPanel();
  if (shopPanel && shopPanel.classList.contains('open')) renderShopPanel();
  if (spinWheelPanel && spinWheelPanel.classList.contains('open')) renderSpinWheelPanel();
  if (tradePanel && tradePanel.classList.contains('open')) renderTradePanel();
  if (adminPanel && adminPanel.classList.contains('open')) renderAdminPanel();
  updateLeaderboard();
}

function setLanguage(lang) {
  if (!TRANSLATIONS[lang]) lang = LANGUAGE_FALLBACK;
  currentLanguage = lang;
  localStorage.setItem('gameLanguage', lang);
  quickChatMessages = QUICK_CHAT_PRESETS[currentLanguage] || QUICK_CHAT_PRESETS[LANGUAGE_FALLBACK];
  applyTranslations();
  setStatusText(currentStatusKey);
  updateOnlineCount(lastOnlineCount);
  updateScoreDisplay();
  showLoginError(lastLoginErrorMessage);
  refreshChatToggleLabel();
  if (minimapToggleBtn) {
    if (minimapState === 'hidden') {
      minimapToggleBtn.textContent = t('minimapOpen');
    } else if (minimapState === 'normal') {
      minimapToggleBtn.textContent = t('minimapSmall');
    } else {
      minimapToggleBtn.textContent = t('minimapLarge');
    }
  }
  refreshPanelsForLanguage();
  if (quickChatPanel && quickChatPanel.classList.contains('open')) renderQuickChatPanel();
}

function toggleLanguage() {
  setLanguage(currentLanguage === 'he' ? 'en' : 'he');
}

if (languageToggleLogin) languageToggleLogin.addEventListener('click', toggleLanguage);
if (languageToggleBtn) languageToggleBtn.addEventListener('click', toggleLanguage);

applyTranslations();
setStatusText(currentStatusKey);
updateOnlineCount(lastOnlineCount);

let myId = null;
let world = { width: 2000, height: 2000 };
const players = {}; // id -> { id, x, y, name, color, score, coins }
const collectibles = {}; // id -> { id, x, y, type, value }
let collectibleTypes = {};
let leaderboard = [];
let isAdmin = false;
let adminUsersSnapshot = [];

function updateAdminUi() {
  if (!adminBtn) return;
  // כפתור פאנל מנהלים יופיע רק למנהלים אמיתיים
  adminBtn.style.display = isAdmin ? 'inline-block' : 'none';
}

// Audio: צלילי חיבור / שיר רקע
let audioCtx = null;
let masterGain = null;
let bgInterval = null;
// הפעלת סאונד כברירת מחדל – הסאונד יתחיל אוטומטית כשנכנסים למשחק (אם הדפדפן מרשה)
let soundEnabled = true;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.6;
  masterGain.connect(audioCtx.destination);
}

function playJoinSound() {
  if (!soundEnabled) return;
  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 880;
  const now = audioCtx.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.3, now + 0.02);
  gain.gain.linearRampToValueAtTime(0, now + 0.25);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.3);
}

function startBackgroundMusic() {
  if (!soundEnabled) return;
  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  if (bgInterval) return;

  // מוזיקת רקע מרגיעה – גל סינוס נמוך + לופ רך, בלי "פסנתר"
  bgInterval = setInterval(() => {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;

    // צליל בסיסי איטי (פד רך)
    const baseOsc = audioCtx.createOscillator();
    const baseGain = audioCtx.createGain();
    baseOsc.type = 'sine';
    // נבחר אחת מכמה תדרים נמוכים ליצירת אווירה רגועה
    const freqs = [140, 176, 196]; // תווים נמוכים ונעימים
    const f = freqs[Math.floor(Math.random() * freqs.length)];
    baseOsc.frequency.value = f;
    baseGain.gain.setValueAtTime(0, now);
    baseGain.gain.linearRampToValueAtTime(0.04, now + 0.3);
    baseGain.gain.linearRampToValueAtTime(0.0, now + 3.0);

    baseOsc.connect(baseGain);
    baseGain.connect(masterGain);
    baseOsc.start(now);
    baseOsc.stop(now + 3.2);

    // "אויר" שקט ברקע (noise עדין מסונן)
    const noise = audioCtx.createBufferSource();
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 1.5, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }
    noise.buffer = buffer;
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 800;
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0, now);
    noiseGain.gain.linearRampToValueAtTime(0.015, now + 0.4);
    noiseGain.gain.linearRampToValueAtTime(0, now + 1.5);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);
    noise.start(now);
    noise.stop(now + 1.6);
  }, 3200);
}

function stopBackgroundMusic() {
  if (bgInterval) {
    clearInterval(bgInterval);
    bgInterval = null;
  }
}

// Isometric tile system
const TILE_SIZE = 64; // Size of a tile in pixels (isometric)
const ROOM_WIDTH = 20; // Number of tiles wide
const ROOM_HEIGHT = 15; // Number of tiles tall

// Isometric conversion functions
function tileToScreen(tileX, tileY) {
  const isoX = (tileX - tileY) * (TILE_SIZE / 2);
  const isoY = (tileX + tileY) * (TILE_SIZE / 4);
  return { x: isoX, y: isoY };
}

function screenToTile(screenX, screenY) {
  // Convert screen coordinates to tile coordinates (inverse of tileToScreen)
  // From: isoX = (tileX - tileY) * (TILE_SIZE / 2)
  //      isoY = (tileX + tileY) * (TILE_SIZE / 4)
  // Solve for tileX and tileY:
  const tileX = Math.round((screenX / (TILE_SIZE / 2) + screenY / (TILE_SIZE / 4)) / 2);
  const tileY = Math.round((screenY / (TILE_SIZE / 4) - screenX / (TILE_SIZE / 2)) / 2);
  return { tileX, tileY };
}

// Camera & player visuals
const CAMERA = { x: 0, y: 0, zoom: 1.0 };
const PLAYER_SCALE = 1.0;
const SMOOTHING = 20; // Higher = smoother movement

// ============================================
// מערכת תנועה חלקה (Smooth Movement System)
// ============================================
// פרמטרים ניתנים לכוונון
const MOVEMENT_CONFIG = {
  speed: 120,              // מהירות תנועה (פיקסלים לשנייה)
  stopThreshold: 5,        // סף עצירה (פיקסלים) - עצירה כשמגיעים קרוב לנקודה
  lerpFactor: 0.15,        // גורם החלקה (0-1) - גבוה יותר = חלק יותר אבל איטי יותר
  animationSpeed: 8,       // מהירות אנימציה (frames per second)
  walkAnimationSpeed: 10,  // מהירות אנימציית הליכה
  idleAnimationSpeed: 2    // מהירות אנימציית מנוחה
};

// מצב תנועה של השחקן
const playerMovement = {
  currentX: 0,           // מיקום נוכחי (world coordinates)
  currentY: 0,
  targetX: 0,            // יעד תנועה
  targetY: 0,
  velocityX: 0,          // מהירות נוכחית (להחלקה)
  velocityY: 0,
  isMoving: false,       // האם השחקן בתנועה
  animationState: 'IDLE', // 'WALK' או 'IDLE'
  animationFrame: 0,     // פריים נוכחי באנימציה
  animationTime: 0       // זמן מצטבר לאנימציה
};

// מעקב אחרי עדכוני מיקום לשרת
let lastPositionUpdateTime = 0;
const POSITION_UPDATE_INTERVAL = 100; // עדכון כל 100ms

// גבולות המפה (world coordinates)
const WORLD_BOUNDS = {
  minX: -500,
  minY: -500,
  maxX: 500,
  maxY: 500
};

// פונקציה לנרמול וקטור
function normalizeVector(x, y) {
  const length = Math.sqrt(x * x + y * y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: x / length, y: y / length };
}

// פונקציה ל-lerp (linear interpolation)
function lerp(start, end, factor) {
  return start + (end - start) * factor;
}

// פונקציה לבדיקת גבולות
function clampToBounds(x, y) {
  return {
    x: Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, x)),
    y: Math.max(WORLD_BOUNDS.minY, Math.min(WORLD_BOUNDS.maxY, y))
  };
}

// פונקציה להתחלת תנועה לנקודה
function startMovementTo(targetX, targetY) {
  // הגבל את היעד לגבולות המפה
  const clamped = clampToBounds(targetX, targetY);
  playerMovement.targetX = clamped.x;
  playerMovement.targetY = clamped.y;
  playerMovement.isMoving = true;
  playerMovement.animationState = 'WALK';
}

// פונקציה לבדיקת איסוף מטבעות (במערכת החדשה)
function checkCollectibleCollection() {
  const me = players[myId];
  if (!me) return;
  
  // רדיוס איסוף מטבעות (פיקסלים) - הגדל את הרדיוס כדי שיהיה קל יותר לאסוף
  const COLLECTION_RADIUS = 35;
  
  // קבל את המיקום הנוכחי של השחקן
  let playerX, playerY;
  const hasNewMovementSystem = playerMovement.currentX !== undefined && playerMovement.currentY !== undefined;
  
  if (hasNewMovementSystem && (playerMovement.isMoving || Math.abs(playerMovement.currentX) > 0.1 || Math.abs(playerMovement.currentY) > 0.1)) {
    playerX = playerMovement.currentX;
    playerY = playerMovement.currentY;
  } else {
    // נסיגה למערכת tiles
    const tileX = me.tileX || 0;
    const tileY = me.tileY || 0;
    const tilePos = tileToScreen(tileX, tileY);
    playerX = tilePos.x;
    playerY = tilePos.y;
    
    // עדכן את המיקום במערכת החדשה
    if (!hasNewMovementSystem || (!playerMovement.isMoving && Math.abs(playerMovement.currentX) < 0.1 && Math.abs(playerMovement.currentY) < 0.1)) {
      playerMovement.currentX = playerX;
      playerMovement.currentY = playerY;
    }
  }
  
  // בדוק כל מטבע
  for (const id in collectibles) {
    const c = collectibles[id];
    const typeInfo = collectibleTypes[c.type];
    if (!typeInfo) continue;
    
    // המרת מיקום מטבע מ-tile coordinates ל-world coordinates
    if (typeof c.tileX !== 'number' || typeof c.tileY !== 'number') continue;
    
    const collectiblePos = tileToScreen(c.tileX, c.tileY);
    const collectibleX = collectiblePos.x;
    const collectibleY = collectiblePos.y;
    
    // חישוב מרחק מהשחקן למטבע
    const dx = playerX - collectibleX;
    const dy = playerY - collectibleY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // אם השחקן קרוב מספיק למטבע - אסוף אותו
    if (distance <= COLLECTION_RADIUS) {
      // שלח אירוע לשרת לאיסוף המטבע
      socket.emit('player:collectCollectible', { 
        collectibleId: id,
        tileX: c.tileX,
        tileY: c.tileY
      });
      
      // הסר את המטבע מהתצוגה מיד (לפני שהשרת מאשר)
      // השרת ישלח אישור עם collectible:collected
      break; // אסוף מטבע אחד בכל פעם
    }
  }
}

// פונקציה לעדכון תנועה (קריאה בכל frame)
function updateMovement(deltaTime) {
  // בדיקת איסוף מטבעות (בכל frame)
  checkCollectibleCollection();
  
  if (!playerMovement.isMoving) {
    // במנוחה - אנימציית IDLE
    playerMovement.animationState = 'IDLE';
    playerMovement.animationTime += deltaTime * MOVEMENT_CONFIG.idleAnimationSpeed;
    playerMovement.animationFrame = Math.floor(playerMovement.animationTime) % 4; // 4 frames ל-IDLE
    return;
  }

  // חישוב וקטור כיוון
  const dx = playerMovement.targetX - playerMovement.currentX;
  const dy = playerMovement.targetY - playerMovement.currentY;
  const distance = Math.sqrt(dx * dx + dy * dy);

  // בדיקה אם הגענו ליעד (בתוך סף העצירה)
  if (distance <= MOVEMENT_CONFIG.stopThreshold) {
    // הגענו ליעד - עצור
    playerMovement.currentX = playerMovement.targetX;
    playerMovement.currentY = playerMovement.targetY;
    playerMovement.velocityX = 0;
    playerMovement.velocityY = 0;
    playerMovement.isMoving = false;
    playerMovement.animationState = 'IDLE';
    playerMovement.animationTime = 0;
    playerMovement.animationFrame = 0;
    return;
  }

  // חישוב כיוון נורמלי
  const direction = normalizeVector(dx, dy);

  // חישוב מהירות רצויה
  const desiredVelocityX = direction.x * MOVEMENT_CONFIG.speed;
  const desiredVelocityY = direction.y * MOVEMENT_CONFIG.speed;

  // החלקת מהירות (lerp)
  playerMovement.velocityX = lerp(
    playerMovement.velocityX,
    desiredVelocityX,
    MOVEMENT_CONFIG.lerpFactor
  );
  playerMovement.velocityY = lerp(
    playerMovement.velocityY,
    desiredVelocityY,
    MOVEMENT_CONFIG.lerpFactor
  );

  // עדכון מיקום
  const newX = playerMovement.currentX + playerMovement.velocityX * deltaTime;
  const newY = playerMovement.currentY + playerMovement.velocityY * deltaTime;

  // הגבל לגבולות המפה
  const clamped = clampToBounds(newX, newY);
  playerMovement.currentX = clamped.x;
  playerMovement.currentY = clamped.y;

  // עדכון אנימציית הליכה
  playerMovement.animationState = 'WALK';
  playerMovement.animationTime += deltaTime * MOVEMENT_CONFIG.walkAnimationSpeed;
  playerMovement.animationFrame = Math.floor(playerMovement.animationTime) % 4; // 4 frames ל-WALK
}

// פונקציה לעדכון מצלמה (camera follow)
function updateCamera(deltaTime) {
  const me = players[myId];
  if (!me) return;

  // השתמש במיקום הנוכחי של השחקן (או tile position אם עדיין משתמשים ב-tiles)
  let playerX, playerY;
  
  // בדוק אם המיקום במערכת החדשה מוגדר (גם אם 0,0 זה מיקום תקף)
  const hasNewMovementSystem = playerMovement.currentX !== undefined && playerMovement.currentY !== undefined;
  
  if (hasNewMovementSystem && (playerMovement.isMoving || Math.abs(playerMovement.currentX) > 0.1 || Math.abs(playerMovement.currentY) > 0.1)) {
    // השתמש במערכת התנועה החדשה
    playerX = playerMovement.currentX;
    playerY = playerMovement.currentY;
  } else {
    // נסיגה למערכת tiles (אם עדיין קיימת) - גם עדכן את המיקום החדש
    const tileX = me.tileX || 0;
    const tileY = me.tileY || 0;
    const tilePos = tileToScreen(tileX, tileY);
    playerX = tilePos.x;
    playerY = tilePos.y;
    
    // עדכן את המיקום במערכת החדשה (אם לא עודכן)
    if (!hasNewMovementSystem || (!playerMovement.isMoving && Math.abs(playerMovement.currentX) < 0.1 && Math.abs(playerMovement.currentY) < 0.1)) {
      playerMovement.currentX = playerX;
      playerMovement.currentY = playerY;
      playerMovement.targetX = playerX;
      playerMovement.targetY = playerY;
    }
  }

  // החלקת מצלמה (lerp) למרכז השחקן
  const cameraLerp = 0.1; // גורם החלקה למצלמה
  CAMERA.x = lerp(CAMERA.x, playerX, cameraLerp);
  CAMERA.y = lerp(CAMERA.y, playerY, cameraLerp);
}

// For orientation and smoother visuals
const lastPos = {}; // id -> {tileX, tileY}
const lastAngle = {}; // id -> rad
const walkPhase = {}; // id -> phase for walk cycle
let lastTime = performance.now();
// Rate limiting for socket requests (prevent speedhack spam)
let socketRequestTimes = {};
const MAX_REQUESTS_PER_SECOND = 10; // Maximum requests per second per event type

// Helper function to rate limit socket requests (prevent speedhack)
function canMakeRequest(eventType) {
  const now = Date.now();
  if (!socketRequestTimes[eventType]) {
    socketRequestTimes[eventType] = [];
  }
  
  // Remove requests older than 1 second
  socketRequestTimes[eventType] = socketRequestTimes[eventType].filter(time => now - time < 1000);
  
  // Check if we've exceeded the rate limit
  if (socketRequestTimes[eventType].length >= MAX_REQUESTS_PER_SECOND) {
    return false;
  }
  
  // Record this request
  socketRequestTimes[eventType].push(now);
  return true;
}
// Click-to-move target (tile coords)
let currentTarget = null;
// Chat bubbles per player
const bubbles = {}; // id -> { text, ts }
// Smoothed render positions
const renderPos = {}; // id -> {x,y}

// מצב המפה: 'normal' (קטנה), 'large' (גדולה), 'hidden' (מוחבאת לגמרי)
let minimapState = 'normal';

function updateMinimapSize() {
  if (!minimap) return;
  let size;
  if (minimapState === 'large') {
    size = 320;
  } else if (minimapState === 'normal') {
    size = 180;
  } else {
    size = 0;
  }
  minimap.width = size || 1;   // גודל טכני מינימלי כדי למנוע בעיות, גם כשהמפה מוסתרת
  minimap.height = size || 1;
  minimap.style.width = size ? `${size}px` : '0px';
  minimap.style.height = size ? `${size}px` : '0px';
  minimap.style.display = minimapState === 'hidden' ? 'none' : 'block';
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  updateMinimapSize();
}
window.addEventListener('resize', resize);
resize();

// Pathfinding - simple path from current tile to target tile
function findPath(startX, startY, endX, endY) {
  const path = [];
  let currentX = startX;
  let currentY = startY;
  
  while (currentX !== endX || currentY !== endY) {
    path.push({ tileX: currentX, tileY: currentY });
    
    // Move one step closer to target (prefer horizontal then vertical)
    if (currentX < endX) {
      currentX++;
    } else if (currentX > endX) {
      currentX--;
    } else if (currentY < endY) {
      currentY++;
    } else if (currentY > endY) {
      currentY--;
    }
  }
  
  // Add final destination
  path.push({ tileX: endX, tileY: endY });
  return path;
}

// Movement queue for smooth animation
let movementQueue = [];
let isMoving = false;

// Character rotation with mouse wheel (when mouse is over player)
let characterRotation = 0; // 0=Down, 1=Left, 2=Up, 3=Right
let isMouseOverPlayer = false;

// Mouse hover tracking
let hoveredTile = null;
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  
  // Convert screen coordinates to world coordinates
  const worldX = (sx - canvas.width/2) / CAMERA.zoom + CAMERA.x;
  const worldY = (sy - canvas.height/2) / CAMERA.zoom + CAMERA.y;
  
  // Convert to tile coordinates
  const { tileX, tileY } = screenToTile(worldX, worldY);
  
  // Update hovered tile
  if (tileX >= 0 && tileX < ROOM_WIDTH && tileY >= 0 && tileY < ROOM_HEIGHT) {
    hoveredTile = { tileX, tileY };
  } else {
    hoveredTile = null;
  }
  
  // Check if mouse is over player
  const me = players[myId];
  if (me) {
    const { x: playerX, y: playerY } = tileToScreen(me.tileX || 0, me.tileY || 0);
    const distToPlayer = Math.hypot(worldX - playerX, worldY - playerY);
    const playerRadius = 20 * PLAYER_SCALE; // Approximate player size
    isMouseOverPlayer = distToPlayer < playerRadius;
  } else {
    isMouseOverPlayer = false;
  }
});

canvas.addEventListener('mouseleave', () => {
  hoveredTile = null;
  isMouseOverPlayer = false;
});

// Rotate character with mouse wheel (only when mouse is over player)
canvas.addEventListener('wheel', (e) => {
  if (!isMouseOverPlayer) {
    // If not over player, allow zoom to work
    return;
  }
  
  e.preventDefault();
  
  // Rotate character direction
  if (e.deltaY > 0) {
    // Scroll down - rotate clockwise (Down -> Right -> Up -> Left -> Down)
    characterRotation = (characterRotation + 1) % 4;
  } else {
    // Scroll up - rotate counter-clockwise (Down -> Left -> Up -> Right -> Down)
    characterRotation = (characterRotation + 3) % 4;
  }
  
  // Update player's last direction to match rotation
  const me = players[myId];
  if (me) {
    me.lastDirection = characterRotation;
  }
}, { passive: false });

// Rate limiting for movement requests (prevent speedhack spam)
let lastMoveRequest = 0;
const MIN_MOVE_INTERVAL = 100; // Minimum 100ms between move requests

// ============================================
// מערכת לחיצה לתנועה חלקה (Smooth Click-to-Move)
// ============================================
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  
  // המרת קואורדינטות מסך לקואורדינטות עולם (world coordinates)
  const worldX = (sx - canvas.width/2) / CAMERA.zoom + CAMERA.x;
  const worldY = (sy - canvas.height/2) / CAMERA.zoom + CAMERA.y;
  
  const me = players[myId];
  if (!me) return;
  
  // בדיקה אם לחיצה ישירה על מטבע
  let clickedCollectible = null;
  const COLLECTIBLE_CLICK_RADIUS = 30; // רדיוס לחיצה על מטבע
  
  for (const id in collectibles) {
    const c = collectibles[id];
    const typeInfo = collectibleTypes[c.type];
    if (!typeInfo) continue;
    
    // המרת מיקום מטבע מ-tile coordinates ל-world coordinates
    if (typeof c.tileX !== 'number' || typeof c.tileY !== 'number') continue;
    
    const collectiblePos = tileToScreen(c.tileX, c.tileY);
    const collectibleWorldX = collectiblePos.x;
    const collectibleWorldY = collectiblePos.y;
    
    // המרת מיקום המטבע לקואורדינטות מסך
    const collectibleScreenX = (collectibleWorldX - CAMERA.x) * CAMERA.zoom + canvas.width / 2;
    const collectibleScreenY = (collectibleWorldY - CAMERA.y) * CAMERA.zoom + canvas.height / 2;
    
    // חישוב מרחק בפיקסלי מסך
    const distToCollectible = Math.hypot(sx - collectibleScreenX, sy - collectibleScreenY);
    
    if (distToCollectible < COLLECTIBLE_CLICK_RADIUS) {
      clickedCollectible = { id, c };
      break;
    }
  }
  
  // אם לחיצה ישירה על מטבע - אסוף אותו
  if (clickedCollectible) {
    socket.emit('player:collectCollectible', { 
      collectibleId: clickedCollectible.id,
      tileX: clickedCollectible.c.tileX,
      tileY: clickedCollectible.c.tileY
    });
    e.stopPropagation();
    return;
  }
  
  // בדיקה אם לחיצה ישירה על שחקן (לפתיחת פרופיל)
  let clickedPlayer = null;
  
  for (const id in players) {
    const p = players[id];
    if (p.isInvisible || p.isGhost) continue;
    
    // קבלת מיקום השחקן (מערכת חדשה או ישנה)
    let playerX, playerY;
    if (id === myId && (playerMovement.isMoving || playerMovement.currentX !== 0 || playerMovement.currentY !== 0)) {
      playerX = playerMovement.currentX;
      playerY = playerMovement.currentY;
    } else {
      const playerTileX = p.tileX || 0;
      const playerTileY = p.tileY || 0;
      const tilePos = tileToScreen(playerTileX, playerTileY);
      playerX = tilePos.x;
      playerY = tilePos.y;
    }
    
    // המרת מיקום השחקן לקואורדינטות מסך
    const playerScreenX = (playerX - CAMERA.x) * CAMERA.zoom + canvas.width / 2;
    const playerScreenY = (playerY - CAMERA.y) * CAMERA.zoom + canvas.height / 2;
    
    // חישוב מרחק בפיקסלי מסך
    const distToPlayer = Math.hypot(sx - playerScreenX, sy - playerScreenY);
    const playerRadius = 25; // רדיוס קטן - רק לחיצה ישירה על השחקן
    
    if (distToPlayer < playerRadius) {
      clickedPlayer = p;
      break;
    }
  }
  
  // אם לחיצה ישירה על שחקן - פתח פרופיל
  if (clickedPlayer) {
    openProfile(clickedPlayer);
    e.stopPropagation();
    return;
  }
  
  // בדוק אם הנקודה שנבחרה נמצאת בתוך גבולות המפה
  const clamped = clampToBounds(worldX, worldY);
  
  // אם הנקודה מחוץ למפה, הגבל אותה לגבולות
  // התחל תנועה חלקה לנקודת הלחיצה
  startMovementTo(worldX, worldY);
});

// Right-click cancels target
canvas.addEventListener('contextmenu', (e) => { 
  e.preventDefault(); 
  currentTarget = null;
  movementQueue = [];
  isMoving = false;
});

// Handle movement queue - move to next tile when reached current one
// Use time-based check to prevent speedhack issues
let lastMovementCheck = 0;
setInterval(() => {
  // Prevent speedhack - always use real time
  const now = Date.now();
  const timeSinceLastCheck = now - lastMovementCheck;
  
  // Only process movement if enough time has passed (min 100ms)
  if (timeSinceLastCheck < 100) return;
  lastMovementCheck = now;
  
  const me = players[myId];
  if (!me || !isMoving || movementQueue.length === 0) return;
  
  // Check if we've reached the current target tile
  const currentTargetTile = movementQueue[0];
  if (me.tileX === currentTargetTile.tileX && me.tileY === currentTargetTile.tileY) {
    // Reached this tile, move to next (rate limited)
    movementQueue.shift();
    if (movementQueue.length > 0) {
      if (!canMakeRequest('player:moveToTile')) return; // Rate limit
      const nextTile = movementQueue[0];
      socket.emit('player:moveToTile', nextTile);
    } else {
      // Reached final destination
      isMoving = false;
      currentTarget = null;
    }
  }
}, 100); // Check every 100ms

// Normal keyboard movement (Arrow keys or WASD)
const keysPressed = {}; // Track which keys are currently pressed
let lastKeyboardMove = 0;
const KEYBOARD_MOVE_INTERVAL = 150; // Move every 150ms when key is held

// Check if user is typing in an input field
function isTyping() {
  const activeEl = document.activeElement;
  return activeEl && (
    activeEl.tagName === 'INPUT' || 
    activeEl.tagName === 'TEXTAREA' ||
    activeEl.isContentEditable
  );
}

// Handle keyboard movement
function handleKeyboardMovement() {
  if (isTyping()) return; // Don't move if typing in input field
  
  const me = players[myId];
  if (!me) return;
  
  const now = Date.now();
  if (now - lastKeyboardMove < KEYBOARD_MOVE_INTERVAL) return;
  lastKeyboardMove = now;
  
  const currentX = me.tileX || 0;
  const currentY = me.tileY || 0;
  let targetX = currentX;
  let targetY = currentY;
  let moved = false;
  
  // Check which keys are pressed and calculate target tile
  // In isometric: Up=decrease Y, Down=increase Y, Left=decrease X, Right=increase X
  if (keysPressed['ArrowUp'] || keysPressed['w'] || keysPressed['W']) {
    // Move up visually (decrease Y in tile coordinates)
    targetY = Math.max(0, currentY - 1);
    moved = true;
  }
  if (keysPressed['ArrowDown'] || keysPressed['s'] || keysPressed['S']) {
    // Move down visually (increase Y in tile coordinates)
    targetY = Math.min(ROOM_HEIGHT - 1, currentY + 1);
    moved = true;
  }
  if (keysPressed['ArrowLeft'] || keysPressed['a'] || keysPressed['A']) {
    // Move left visually (decrease X in tile coordinates)
    targetX = Math.max(0, currentX - 1);
    moved = true;
  }
  if (keysPressed['ArrowRight'] || keysPressed['d'] || keysPressed['D']) {
    // Move right visually (increase X in tile coordinates)
    targetX = Math.min(ROOM_WIDTH - 1, currentX + 1);
    moved = true;
  }
  
  // If a key is pressed and we're not already at the target, move
  if (moved && (targetX !== currentX || targetY !== currentY)) {
    // Cancel any existing click-to-move path
    currentTarget = null;
    movementQueue = [];
    isMoving = false;
    
    // Move to the target tile (rate limited)
    if (canMakeRequest('player:moveToTile')) {
      socket.emit('player:moveToTile', { tileX: targetX, tileY: targetY });
    }
  }
}

// Track key presses
document.addEventListener('keydown', (e) => {
  // Don't handle movement keys if typing
  if (isTyping()) return;
  
  const key = e.key;
  // Only track movement keys
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 'a', 'A', 's', 'S', 'd', 'D'].includes(key)) {
    keysPressed[key] = true;
    e.preventDefault(); // Prevent default scrolling behavior
    handleKeyboardMovement(); // Start moving immediately
  }
});

document.addEventListener('keyup', (e) => {
  const key = e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 'a', 'A', 's', 'S', 'd', 'D'].includes(key)) {
    keysPressed[key] = false;
  }
});

// Continuously move while keys are held
setInterval(() => {
  if (Object.keys(keysPressed).length > 0) {
    handleKeyboardMovement();
  }
}, KEYBOARD_MOVE_INTERVAL);

// Chat UI
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');

// --- Simple login helpers + hashing סיסמה בצד הלקוח ---

async function hashPasswordClient(password) {
  const enc = new TextEncoder().encode(String(password));
  const buf = await crypto.subtle.digest('SHA-256', enc);
  const view = new Uint8Array(buf);
  let hex = '';
  for (let i = 0; i < view.length; i++) {
    hex += view[i].toString(16).padStart(2, '0');
  }
  return hex;
}

async function emitLogin(username, password, cb) {
  const passHash = await hashPasswordClient(password);
  socket.emit('auth:login', { username, passHash }, cb);
}

async function emitRegister(username, password, cb) {
  const passHash = await hashPasswordClient(password);
  socket.emit('auth:register', { username, passHash }, cb);
}
function hideLoginOverlay() {
  if (loginOverlay) {
    loginOverlay.style.display = 'none';
  }
}

const AUTH_ERROR_MAP = {
  'נא למלא שם משתמש וסיסמה': 'loginErrorMissing',
  'שם המשתמש כבר קיים': 'loginErrorExists',
  'שגיאה בהתחברות': 'loginErrorGeneric',
  'שגיאה בהרשמה': 'registerErrorGeneric',
  'משתמש לא קיים או סיסמה שגויה': 'loginErrorInvalid'
};

function resolveAuthError(msg) {
  if (!msg) return '';
  const key = AUTH_ERROR_MAP[msg];
  if (key) return t(key);
  return msg;
}

function showLoginError(msg) {
  if (loginErrorEl) {
    lastLoginErrorMessage = msg || '';
    loginErrorEl.textContent = resolveAuthError(lastLoginErrorMessage);
  }
}

function tryAutoLogin() {
  if (!loginUsernameInput || !loginPasswordInput) return;
  const raw = window.localStorage.getItem('gameUserCreds');
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (!data || !data.username || !data.password) return;
    loginUsernameInput.value = data.username;
    loginPasswordInput.value = data.password;
    emitLogin(data.username, data.password, (res) => {
      if (res && res.ok) {
        hideLoginOverlay();
        showLoginError('');
        if (nameInput) {
          nameInput.value = data.username;
          nameInput.disabled = true;
        }

        // עדכן הרשאת מנהל גם בהתחברות אוטומטית
        isAdmin = !!res.isAdmin;
        updateAdminUi();
      } else if (res && res.error) {
        showLoginError(res.error);
      }
    });
  } catch (_e) {
    // ignore broken localStorage
  }
}

// Logout: clear saved user and חזרה למסך התחברות
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    try {
      window.localStorage.removeItem('gameUserCreds');
    } catch (_e) {}

    // ננקה את השם המוצג למעלה
    if (nameInput) {
      nameInput.value = '';
      nameInput.disabled = false;
    }

    // יציאה מחשבון – ודא שהלקוח מפסיק להתנהג כמנהל
    isAdmin = false;
    updateAdminUi();

    // נציג שוב את חלון ההתחברות / הרשמה
    if (loginOverlay) {
      loginOverlay.style.display = 'flex';
    }
    if (loginUsernameInput) loginUsernameInput.value = '';
    if (loginPasswordInput) loginPasswordInput.value = '';
    showLoginError('');
  });
}

// Function to handle login
function handleLogin() {
  const username = loginUsernameInput.value.trim();
  const password = loginPasswordInput.value;
  if (!username || !password) {
    showLoginError(t('loginErrorMissing'));
    return;
  }
  emitLogin(username, password, (res) => {
    if (res && res.ok) {
      window.localStorage.setItem('gameUserCreds', JSON.stringify({ username, password }));
      hideLoginOverlay();
      showLoginError('');
      if (nameInput) {
        nameInput.value = username;
        // עדכן גם שם בשרת (ליתר ביטחון)
        socket.emit('player:updateName', username);
        nameInput.disabled = true;
      }

      // עדכן הרשאת מנהל לפי מה שהשרת החזיר
      isAdmin = !!res.isAdmin;
      updateAdminUi();
    } else if (res && res.error) {
      showLoginError(res.error);
    } else {
      showLoginError(t('loginErrorGeneric'));
    }
  });
}

if (loginBtn && loginUsernameInput && loginPasswordInput) {
  // Login button click
  loginBtn.addEventListener('click', handleLogin);
  
  // Enter key press in username or password fields
  loginUsernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // If username has value, try to login (password might be auto-filled)
      if (loginUsernameInput.value.trim()) {
        handleLogin();
      }
    }
  });
  
  loginPasswordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleLogin();
    }
  });
}

// Function to handle registration
function handleRegister() {
  const username = loginUsernameInput.value.trim();
  const password = loginPasswordInput.value;
  if (!username || !password) {
    showLoginError(t('loginErrorMissing'));
    return;
  }
  emitRegister(username, password, (res) => {
    if (res && res.ok) {
      window.localStorage.setItem('gameUserCreds', JSON.stringify({ username, password }));
      hideLoginOverlay();
      showLoginError('');
      if (nameInput) {
        nameInput.value = username;
        socket.emit('player:updateName', username);
        nameInput.disabled = true;
      }

      // עדכון הרשאת מנהל על פי תשובת השרת
      isAdmin = !!res.isAdmin;
      updateAdminUi();
    } else if (res && res.error) {
      showLoginError(res.error);
    } else {
      showLoginError(t('registerErrorGeneric'));
    }
  });
}

if (registerBtn && loginUsernameInput && loginPasswordInput) {
  // Register button click
  registerBtn.addEventListener('click', handleRegister);
}

// Emoji picker
const EMOJIS = ['🙂','😂','😍','👍','🔥','❤️','🎉','✨','😎','🤔','🙏','👏','😴','🤖','🐱','⚽','🎮','🎵','🍕','🍔','🍟','🍩','🍓','☕','🌙','🌧️','🌈','🚀','📷','💡','🧠'];
function renderEmojiPanel() {
  emojiPanel.innerHTML = '';
  EMOJIS.forEach(ch => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'emojiItem';
    b.textContent = ch;
    b.addEventListener('click', () => {
      insertAtCursor(chatInput, ch);
      closeEmojiPanel();
    });
    emojiPanel.appendChild(b);
  });
}
function openEmojiPanel() {
  if (!emojiPanel.classList.contains('open')) {
    renderEmojiPanel();
    emojiPanel.classList.add('open');
    emojiPanel.setAttribute('aria-hidden', 'false');
  }
}
function closeEmojiPanel() {
  emojiPanel.classList.remove('open');
  emojiPanel.setAttribute('aria-hidden', 'true');
}
function toggleEmojiPanel() {
  if (emojiPanel.classList.contains('open')) closeEmojiPanel(); else openEmojiPanel();
}
function insertAtCursor(input, text) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const v = input.value;
  input.value = v.slice(0, start) + text + v.slice(end);
  const pos = start + text.length;
  input.setSelectionRange(pos, pos);
  input.focus();
}
emojiBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleEmojiPanel(); });
document.addEventListener('click', (e) => {
  if (!emojiPanel.contains(e.target) && e.target !== emojiBtn) closeEmojiPanel();
});

function renderQuickChatPanel() {
  if (!quickChatPanel) return;
  quickChatPanel.innerHTML = '';
  (quickChatMessages || []).forEach(msg => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quickChatItem';
    b.textContent = msg;
    b.addEventListener('click', () => {
      sendQuickChatMessage(msg);
      closeQuickChatPanel();
    });
    quickChatPanel.appendChild(b);
  });
}

function openQuickChatPanel() {
  if (!quickChatPanel) return;
  if (!quickChatPanel.classList.contains('open')) {
    renderQuickChatPanel();
    quickChatPanel.classList.add('open');
    quickChatPanel.setAttribute('aria-hidden', 'false');
    // סגור את תפריט האמוג'ים אם פתוח
    closeEmojiPanel();
  }
}

function closeQuickChatPanel() {
  if (!quickChatPanel) return;
  quickChatPanel.classList.remove('open');
  quickChatPanel.setAttribute('aria-hidden', 'true');
}

function toggleQuickChatPanel() {
  if (quickChatPanel.classList.contains('open')) closeQuickChatPanel(); else openQuickChatPanel();
}

// שליחת הודעת צ'אט מובנה (עוברת גם אם המשתמש מושתק)
function sendQuickChatMessage(message) {
  if (message && typeof message === 'string') {
    // שלח את ההודעה לשרת
    socket.emit('chat:quickMessage', message);
  }
}

if (quickChatBtn && quickChatPanel) {
  quickChatBtn.addEventListener('click', (e) => { 
    e.stopPropagation(); 
    toggleQuickChatPanel(); 
  });

  document.addEventListener('click', (e) => {
    if (!quickChatPanel.contains(e.target) && e.target !== quickChatBtn) closeQuickChatPanel();
  });
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeEmojiPanel(); });

// Bag / Inventory UI next to emoji button — modal window with close button
// פריטי התחלה שניתנים ללבישה
const STARTER_ITEMS = [
  { key: 'Apple',         name: 'תפוח',           type: 'wear-hand',  icon: '🍎' },
  { key: 'StarterShirt',  name: 'חולצת התחלה',   type: 'wear-shirt', icon: '👕' },
  { key: 'StarterPants',  name: 'מכנס התחלה',    type: 'wear-pants', icon: '👖' },
  { key: 'StarterHat',    name: 'כובע התחלה',    type: 'wear-hat',   icon: '🧢' },
];
let shopItems = {};
const inventory = [];

// סינון קטגוריות בחנות / תיק
let currentShopFilter = 'all'; // 'all' | 'shirts' | 'pants' | 'hair' | 'accessories'
let currentBagFilter = 'all';

function getItemCategory(slot, id) {
  if (slot === 'shirt') return 'shirts';
  if (slot === 'pants') return 'pants';
  if (slot === 'hair') return 'hair';
  // כל השאר – אביזרים (חרב, מגן, כובעים, גלימות וכו׳)
  return 'accessories';
}
function addSystemMessage(text, color) {
  const div = document.createElement('div');
  div.className = 'msg system';
  div.textContent = text;
  if (color) div.style.color = color;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
function positionBagPanel() {
  // מרכזי: אין מיקום יחסי, המודאל ממורכז ע"י Flex על #bagPanel.
  if (bagPanel) { bagPanel.style.left = ''; bagPanel.style.top = ''; }
}
function renderBagPanel() {
  bagPanel.innerHTML = '';
  const win = document.createElement('div');
  win.className = 'bagWindow';
  const header = document.createElement('div');
  header.className = 'bagHeader';
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = t('bagTitle');
  const close = document.createElement('button');
  close.className = 'closeBtn';
  close.type = 'button';
  close.textContent = '✕';
  close.addEventListener('click', () => closeBagPanel());
  header.appendChild(title); header.appendChild(close);
  const body = document.createElement('div');
  body.className = 'bagBody';

  // Tabs for categories
  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  const bagCategories = [
    { key: 'all', labelKey: 'bagTabAll' },
    { key: 'shirts', labelKey: 'bagTabShirts' },
    { key: 'pants', labelKey: 'bagTabPants' },
    { key: 'hair', labelKey: 'bagTabHair' },
    { key: 'accessories', labelKey: 'bagTabAccessories' }
  ];
  const activeFilter = currentBagFilter || 'all';
  bagCategories.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = t(cat.labelKey);
    btn.className = 'tabBtn' + (activeFilter === cat.key ? ' active' : '');
    btn.addEventListener('click', () => {
      currentBagFilter = cat.key;
      renderBagPanel();
    });
    tabs.appendChild(btn);
  });
  body.appendChild(tabs);

  const grid = document.createElement('div');
  grid.className = 'bagGrid';

  // Helper: קטגוריה לפריטי התחלה
  function starterCategory(item) {
    if (item.type === 'wear-shirt') return 'shirts';
    if (item.type === 'wear-pants') return 'pants';
    if (item.type === 'wear-hat') return 'accessories';
    if (item.type === 'wear-hand') return 'accessories';
    return 'accessories';
  }

  const filter = activeFilter;

  const me = players[myId];

  STARTER_ITEMS.forEach(item => {
    const cat = starterCategory(item);
    if (filter !== 'all' && filter !== cat) return;

    let slot = null;
    if (item.type === 'wear-hand') slot = 'hand';
    else if (item.type === 'wear-shirt') slot = 'shirt';
    else if (item.type === 'wear-pants') slot = 'pants';
    else if (item.type === 'wear-hat') slot = 'hat';

    const isEquipped =
      !!me &&
      !!me.clothes &&
      slot &&
      me.clothes[slot] === item.key;

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'bagCell' + (isEquipped ? ' equipped' : '');
    cell.dataset.itemId = item.key;
    cell.dataset.source = 'starter';
    const icon = document.createElement('div'); icon.className = 'icon'; icon.textContent = item.icon || '🎒';
    const name = document.createElement('div'); name.className = 'name'; name.textContent = getItemDisplayName(item.key, item.name);
    cell.appendChild(icon); cell.appendChild(name);
    cell.addEventListener('click', () => {
      if (tradeState.active && tradeState.selectingFromBag) {
        addSystemMessage(t('tradeBagOnlyShop'));
        tradeState.selectingFromBag = false;
        setTradeBagHint('');
        return;
      }
      if (!slot) return;
      const meNow = players[myId];
      const currently =
        meNow && meNow.clothes ? meNow.clothes[slot] : null;
      const alreadyOn = currently === item.key;

      if (alreadyOn) {
        socket.emit('player:equip', { slot, itemId: null });
        addSystemMessage(t('itemRemoved', { item: getItemDisplayName(item.key, item.name) }));
      } else {
        socket.emit('player:equip', { slot, itemId: item.key });
        const itemLabel = getItemDisplayName(item.key, item.name);
        if (slot === 'hand') {
          addSystemMessage(t('itemEquippedHand', { item: itemLabel }));
        } else {
          addSystemMessage(t('itemEquipped', { item: itemLabel }));
        }
      }
      closeBagPanel();
    });
    grid.appendChild(cell);
  });

  // Add shop items to bag if owned
  if (me && me.inventory) {
    me.inventory.forEach(itemId => {
      const item = shopItems[itemId];
      if (!item) return;
      const cat = getItemCategory(item.slot, itemId);
      if (filter !== 'all' && filter !== cat) return;
      
      const isEquipped =
        !!me &&
        !!me.clothes &&
        me.clothes[item.slot] === itemId;

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'bagCell' + (isEquipped ? ' equipped' : '');
      cell.dataset.itemId = itemId;
      cell.dataset.source = 'inventory';
      const equipSlot = item ? item.slot : null;
      
      // Icons based on slot/type
      let iconChar = '🎒';
      if (itemId === 'SpiderManMask') iconChar = '🕷️';
      else if (itemId === 'BirthdayCrown') iconChar = '👑';
      else if (itemId === 'NinjaMask') iconChar = '🥷';
      else if (item.slot === 'hand') iconChar = '🗡️';
      else if (item.slot === 'offhand') iconChar = '🛡️';
      else if (item.slot === 'hat') iconChar = '⛑️';
      else if (item.slot === 'cape') iconChar = '🧣';
      else if (item.slot === 'shirt') iconChar = '👕';
      else if (item.slot === 'pants') iconChar = '👖';
      else if (item.slot === 'hair') iconChar = '💇';

      const icon = document.createElement('div'); icon.className = 'icon'; icon.textContent = iconChar;
      const name = document.createElement('div'); name.className = 'name'; name.textContent = item.name;
      
      cell.appendChild(icon); cell.appendChild(name);
      
      // Click to equip / unequip
      cell.addEventListener('click', () => {
        if (tradeState.active && tradeState.selectingFromBag) {
          const meNow = players[myId];
          if (meNow && meNow.clothes && equipSlot && meNow.clothes[equipSlot] === itemId) {
            addSystemMessage(t('tradeMustUnequip'));
            return;
          }
          requestTradeAddItem(itemId);
          tradeState.selectingFromBag = false;
          setTradeBagHint('');
          return;
        }
        const meNow = players[myId];
        const current =
          meNow && meNow.clothes ? meNow.clothes[item.slot] : null;
        const alreadyOn = current === itemId;

        const itemLabel = getItemDisplayName(itemId, item.name);
        if (alreadyOn) {
          socket.emit('player:equip', { slot: item.slot, itemId: null });
          addSystemMessage(t('itemRemoved', { item: itemLabel }));
        } else {
          socket.emit('player:equip', { slot: item.slot, itemId: itemId });
          addSystemMessage(t('itemEquipped', { item: itemLabel }));
        }
        closeBagPanel();
      });
      
      grid.appendChild(cell);
    });
  }

  body.appendChild(grid);
  win.appendChild(header); win.appendChild(body);
  bagPanel.appendChild(win);
}
function openBagPanel() {
  if (!bagPanel.classList.contains('open')) {
    renderBagPanel();
    bagPanel.classList.add('open');
    bagPanel.setAttribute('aria-hidden', 'false');
  }
}

const tradeState = {
  active: false,
  tradeId: null,
  partnerId: null,
  partnerName: '',
  myItems: [],
  partnerItems: [],
  myConfirmed: false,
  partnerConfirmed: false,
  selectingFromBag: false,
  completed: false
};

function closeBagPanel() {
  bagPanel.classList.remove('open');
  bagPanel.setAttribute('aria-hidden', 'true');
  if (tradeState.selectingFromBag) {
    tradeState.selectingFromBag = false;
    setTradeBagHint('');
  }
}
function toggleBagPanel() {
  if (bagPanel.classList.contains('open')) closeBagPanel(); else openBagPanel();
}
if (bagBtn) {
  bagBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleBagPanel(); });
}
// סגור את התיק רק בלחיצה על הרקע הכהה (לא כשמשנים קטגוריות)
document.addEventListener('click', (e) => {
  if (bagPanel && e.target === bagPanel) closeBagPanel();
});

// Trade system helpers
let pendingTradeInvite = null;

function setTradeBagHint(text = '') {
  if (tradeBagHint) {
    tradeBagHint.textContent = text;
  }
}

function setTradeCompletionMessage(text = '') {
  if (!tradeCompletionMessage) return;
  tradeCompletionMessage.textContent = text;
  tradeCompletionMessage.style.display = text ? 'block' : 'none';
}

function resetTradeState(keepPanelClosed = false) {
  tradeState.active = false;
  tradeState.tradeId = null;
  tradeState.partnerId = null;
  tradeState.partnerName = '';
  tradeState.myItems = [];
  tradeState.partnerItems = [];
  tradeState.myConfirmed = false;
  tradeState.partnerConfirmed = false;
  tradeState.selectingFromBag = false;
  tradeState.completed = false;
  setTradeBagHint('');
  setTradeCompletionMessage('');
  if (tradeCancelBtn) tradeCancelBtn.textContent = t('tradeCancelButton');
  if (!keepPanelClosed && tradePanel) {
    tradePanel.classList.remove('open');
    tradePanel.setAttribute('aria-hidden', 'true');
  }
}

function updateTradeStatuses() {
  if (tradeMyStatus) {
    tradeMyStatus.textContent = tradeState.myConfirmed ? t('tradeStatusReady') : t('tradeStatusWaiting');
    tradeMyStatus.classList.toggle('ready', tradeState.myConfirmed);
  }
  if (tradePartnerStatus) {
    tradePartnerStatus.textContent = tradeState.partnerConfirmed ? t('tradeStatusReady') : t('tradeStatusWaiting');
    tradePartnerStatus.classList.toggle('ready', tradeState.partnerConfirmed);
  }
}

function renderTradeItems(container, items, canRemove) {
  if (!container) return;
  container.innerHTML = '';
  if (!items || items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'tradeItem';
    empty.textContent = t('tradeNoItems');
    container.appendChild(empty);
    return;
  }
  items.forEach((itemId) => {
    const tradeItemElement = document.createElement('div');
    tradeItemElement.className = 'tradeItem';
    const itemData = shopItems[itemId];
    const label = getItemDisplayName(itemId, itemData ? itemData.name : itemId);
    const span = document.createElement('span');
    span.textContent = label;
    tradeItemElement.appendChild(span);
    if (canRemove) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '✕';
      btn.disabled = tradeState.myConfirmed || tradeState.completed;
      btn.addEventListener('click', () => {
        if (tradeState.tradeId) {
          socket.emit('trade:removeItem', { tradeId: tradeState.tradeId, itemId });
        }
      });
      tradeItemElement.appendChild(btn);
    }
    container.appendChild(tradeItemElement);
  });
}

function renderTradePanel() {
  if (!tradePanel || !tradeState.active) return;
  if (!tradePanel.classList.contains('open')) {
    tradePanel.classList.add('open');
    tradePanel.setAttribute('aria-hidden', 'false');
  }
  if (tradePartnerLabel) {
    tradePartnerLabel.textContent = tradeState.partnerName || t('genericPlayer');
  }
  renderTradeItems(tradeMyItems, tradeState.myItems, true);
  renderTradeItems(tradePartnerItems, tradeState.partnerItems, false);
  updateTradeStatuses();
  if (tradeCancelBtn) {
    tradeCancelBtn.textContent = tradeState.completed ? t('closeButton') : t('tradeCancelButton');
  }
  const completionText = tradeState.completed ? t('tradeCompletionMessage') : '';
  setTradeCompletionMessage(completionText);
  if (tradeConfirmBtn) {
    tradeConfirmBtn.disabled = tradeState.myConfirmed || !tradeState.tradeId || tradeState.completed;
  }
  if (tradeAddItemBtn) {
    tradeAddItemBtn.disabled = tradeState.myConfirmed || !tradeState.tradeId || tradeState.completed;
  }
}

function closeTradePanelUi(sendCancel = false, message = '') {
  if (tradeState.completed) {
    sendCancel = false;
  }
  if (sendCancel && tradeState.active && tradeState.tradeId) {
    socket.emit('trade:cancel', { tradeId: tradeState.tradeId });
  }
  if (message) addSystemMessage(message);
  resetTradeState();
  if (tradePanel) {
    tradePanel.classList.remove('open');
    tradePanel.setAttribute('aria-hidden', 'true');
  }
  if (currentProfilePlayer) {
    updateTradeButton(currentProfilePlayer);
  }
  if (sendTradeRequestBtn) {
    sendTradeRequestBtn.disabled = false;
  }
}

function requestTradeAddItem(itemId) {
  if (!tradeState.active || !tradeState.tradeId) {
    addSystemMessage(t('tradeNoActive'));
    return;
  }
  const me = players[myId];
  if (!me || !Array.isArray(me.inventory) || !me.inventory.includes(itemId)) {
    addSystemMessage(t('tradeInventoryOnly'));
    return;
  }
  socket.emit('trade:addItem', { tradeId: tradeState.tradeId, itemId });
}

function beginTradeBagSelection() {
  if (!tradeState.active || !tradeState.tradeId) return;
  tradeState.selectingFromBag = true;
  setTradeBagHint(t('tradeBagHint'));
  openBagPanel();
}

function showTradeInvite(data) {
  pendingTradeInvite = data;
  if (tradeInvite && tradeInviteText) {
    tradeInviteText.textContent = t('tradeInviteText', { name: data.fromName || t('genericPlayer') });
    tradeInvite.classList.add('visible');
    tradeInvite.setAttribute('aria-hidden', 'false');
  }
}

function hideTradeInvite() {
  pendingTradeInvite = null;
  if (tradeInvite) {
    tradeInvite.classList.remove('visible');
    tradeInvite.setAttribute('aria-hidden', 'true');
  }
}

function applyTradePayload(payload, shouldOpenPanel = false) {
  if (!payload || !payload.tradeId) return;
  tradeState.active = true;
  tradeState.tradeId = payload.tradeId;
  tradeState.partnerId = payload.partnerId;
  tradeState.partnerName = payload.partnerName || t('genericPlayer');
  tradeState.myItems = Array.isArray(payload.myItems) ? payload.myItems : [];
  tradeState.partnerItems = Array.isArray(payload.partnerItems) ? payload.partnerItems : [];
  tradeState.myConfirmed = !!payload.myConfirmed;
  tradeState.partnerConfirmed = !!payload.partnerConfirmed;
  tradeState.selectingFromBag = false;
  tradeState.completed = false;
  setTradeBagHint('');
  if (shouldOpenPanel) {
    renderTradePanel();
  } else {
    renderTradePanel();
  }
  if (currentProfilePlayer) {
    updateTradeButton(currentProfilePlayer);
  }
}

// Friends UI
let friendsData = {
  friends: [], // רשימת חברים (usernames)
  friendsData: [], // נתוני החברים (עם שמות וסטטוס)
  sentRequests: [], // בקשות ששלחתי
  receivedRequests: [] // בקשות שקיבלתי
};

function updateFriendRequestButton(player) {
  if (!sendFriendRequestBtn || !friendRequestStatus || !player) return;
  
  const identifier = player.username || player.id;
  const isFriend = friendsData.friends.includes(identifier);
  const sentRequest = friendsData.sentRequests.includes(identifier);
  const receivedRequest = friendsData.receivedRequests.includes(identifier);
  
  if (player.id === myId) {
    sendFriendRequestBtn.style.display = 'none';
    friendRequestStatus.textContent = '';
    return;
  }
  
  if (isFriend) {
    sendFriendRequestBtn.style.display = 'none';
    friendRequestStatus.textContent = t('friendStatusFriend');
    friendRequestStatus.style.color = '#4CAF50';
  } else if (sentRequest) {
    sendFriendRequestBtn.style.display = 'none';
    friendRequestStatus.textContent = t('friendStatusSent');
    friendRequestStatus.style.color = '#FFA500';
  } else if (receivedRequest) {
    sendFriendRequestBtn.style.display = 'none';
    friendRequestStatus.textContent = t('friendStatusPending');
    friendRequestStatus.style.color = '#2196F3';
  } else {
    sendFriendRequestBtn.style.display = 'block';
    friendRequestStatus.textContent = '';
  }
}

function updateTradeButton(player) {
  if (!sendTradeRequestBtn) return;
  if (!player || player.id === myId) {
    sendTradeRequestBtn.style.display = 'none';
    return;
  }
  sendTradeRequestBtn.style.display = 'block';
  const activeWithThisPlayer = tradeState.active && tradeState.partnerId === player.id;
  if (activeWithThisPlayer) {
    sendTradeRequestBtn.disabled = true;
  } else {
    sendTradeRequestBtn.disabled = tradeState.active;
  }
  sendTradeRequestBtn.textContent = activeWithThisPlayer ? t('tradeActiveButton') : t('sendTradeRequest');
}

function renderFriendsPanel() {
  if (!friendsList || !requestsList) return;
  
  // רשימת חברים
  friendsList.innerHTML = '';
  if (friendsData.friends.length === 0) {
    friendsList.innerHTML = `<div class="emptyList">${t('friendsEmpty')}</div>`;
  } else {
    friendsData.friends.forEach((friendUsername, index) => {
      // נסה למצוא את הנתונים מ-friendsData
      const friendInfo = friendsData.friendsData[index] || {};
      const friendName = friendInfo.name || friendUsername;
      const isOnline = friendInfo.isOnline || false;
      
      // נסה למצוא את השחקן ב-players (אם הוא מחובר)
      const friendPlayer = Object.values(players).find(p => p.username === friendUsername);
      const friendId = friendPlayer ? friendPlayer.id : friendUsername;
      
      const friendItem = document.createElement('div');
      friendItem.className = 'friendItem';
      const displayName = friendPlayer ? (friendPlayer.name || friendPlayer.username || t('genericPlayer')) : (friendName || t('genericPlayer'));
      friendItem.innerHTML = `
        <div class="friendName">${displayName}</div>
        <div class="friendActions">
          ${isOnline && friendPlayer ? `<button class="teleportToFriendBtn" data-friend-id="${friendId}" title="${t('teleportToFriend')}">📍</button>` : ''}
          <button class="removeFriendBtn" data-friend-id="${friendUsername}">${t('removeFriend')}</button>
        </div>
        ${!isOnline ? `<div class="friendStatus">${t('playerOfflineLabel')}</div>` : ''}
      `;
      friendsList.appendChild(friendItem);
    });
  }
  
  // רשימת בקשות
  requestsList.innerHTML = '';
  const allRequests = [
    ...friendsData.receivedRequests.map(id => ({ id, type: 'received' })),
    ...friendsData.sentRequests.map(id => ({ id, type: 'sent' }))
  ];
  
  if (allRequests.length === 0) {
    requestsList.innerHTML = `<div class="emptyList">${t('requestsEmpty')}</div>`;
  } else {
    allRequests.forEach(({ id, type }) => {
      // נסה למצוא את השחקן לפי socket.id או username
      let player = players[id];
      let playerName = id; // fallback ל-username
      
      if (player) {
        playerName = player.name || player.username || id;
      } else {
        // אם לא מצאנו לפי socket.id, נחפש לפי username
        player = Object.values(players).find(p => p.username === id);
        if (player) {
          playerName = player.name || player.username || id;
        } else {
          // אם לא מצאנו בכלל, נשתמש ב-id כ-username
          playerName = id;
        }
      }
      
      const requestItem = document.createElement('div');
      requestItem.className = 'requestItem';
      
      if (type === 'received') {
        requestItem.innerHTML = `
          <div class="requestName">${playerName}</div>
          <div class="requestActions">
            <button class="acceptRequestBtn" data-request-id="${id}">✓</button>
            <button class="rejectRequestBtn" data-request-id="${id}">✗</button>
          </div>
        `;
      } else {
        requestItem.innerHTML = `
          <div class="requestName">${playerName}</div>
          <div class="requestStatus">${t('requestAwaiting')}</div>
        `;
      }
      
      requestsList.appendChild(requestItem);
    });
  }
}

function openFriendsPanel() {
  if (!friendsPanel) return;
  renderFriendsPanel();
  friendsPanel.classList.add('open');
  friendsPanel.setAttribute('aria-hidden', 'false');
}

function closeFriendsPanel() {
  if (!friendsPanel) return;
  friendsPanel.classList.remove('open');
  friendsPanel.setAttribute('aria-hidden', 'true');
}

// Socket handler for friends updates
socket.on('friends:update', (data) => {
  if (data) {
    friendsData.friends = Array.isArray(data.friends) ? data.friends : [];
    friendsData.friendsData = Array.isArray(data.friendsData) ? data.friendsData : [];
    friendsData.sentRequests = Array.isArray(data.sentRequests) ? data.sentRequests : [];
    friendsData.receivedRequests = Array.isArray(data.receivedRequests) ? data.receivedRequests : [];
    
    // עדכן את הפאנל אם פתוח
    if (friendsPanel && friendsPanel.classList.contains('open')) {
      renderFriendsPanel();
    }
    
    // עדכן את כפתור בקשת החברות בפרופיל
    if (currentProfilePlayer) {
      updateFriendRequestButton(currentProfilePlayer);
    }
  }
});

socket.on('trade:request', (data) => {
  if (!data || !data.fromId) return;
  if (tradeState.active) {
    socket.emit('trade:response', { fromId: data.fromId, accept: false });
    return;
  }
  showTradeInvite(data);
});

socket.on('trade:start', (payload) => {
  hideTradeInvite();
  if (!payload) return;
  applyTradePayload(payload, true);
  addSystemMessage(t('tradeStarted', { name: payload.partnerName || t('genericPlayer') }));
});

socket.on('trade:update', (payload) => {
  if (!payload || payload.tradeId !== tradeState.tradeId) return;
  applyTradePayload(payload);
});

socket.on('trade:cancel', (data = {}) => {
  const reason = data.reason || t('tradeCancelled');
  if (data.tradeId && tradeState.tradeId !== data.tradeId) {
    hideTradeInvite();
    if (sendTradeRequestBtn) sendTradeRequestBtn.disabled = false;
    return;
  }
  addSystemMessage(reason);
  hideTradeInvite();
  resetTradeState();
  if (sendTradeRequestBtn) sendTradeRequestBtn.disabled = false;
  if (currentProfilePlayer) updateTradeButton(currentProfilePlayer);
});

socket.on('trade:complete', (data = {}) => {
  addSystemMessage(t('tradeCompleted', { name: data.partnerName || t('genericPlayer') }));
  hideTradeInvite();
  tradeState.completed = true;
  tradeState.myConfirmed = true;
  tradeState.partnerConfirmed = true;
  setTradeCompletionMessage(t('tradeCompletionMessage'));
  renderTradePanel();
  if (sendTradeRequestBtn) sendTradeRequestBtn.disabled = false;
  if (currentProfilePlayer) updateTradeButton(currentProfilePlayer);
});

socket.on('trade:error', (data = {}) => {
  if (data.message) addSystemMessage(data.message);
  if (sendTradeRequestBtn) sendTradeRequestBtn.disabled = false;
});

// Event listeners for friends
if (friendsBtn) {
  friendsBtn.addEventListener('click', (e) => { 
    e.stopPropagation(); 
    openFriendsPanel(); 
  });
}

if (closeFriends) {
  closeFriends.addEventListener('click', () => closeFriendsPanel());
}

document.addEventListener('click', (e) => {
  if (friendsPanel && e.target === friendsPanel) closeFriendsPanel();
});

// Tab switching
const tabBtns = document.querySelectorAll('.tabBtn');
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    if (tab === 'friends') {
      friendsList.style.display = 'block';
      requestsList.style.display = 'none';
    } else {
      friendsList.style.display = 'none';
      requestsList.style.display = 'block';
    }
  });
});

// Send friend request
if (sendFriendRequestBtn) {
  sendFriendRequestBtn.addEventListener('click', () => {
    if (!currentProfilePlayer) return;
    socket.emit('friends:sendRequest', { targetId: currentProfilePlayer.id });
    addSystemMessage(t('friendRequestSent'));
  });
}

if (sendTradeRequestBtn) {
  sendTradeRequestBtn.addEventListener('click', () => {
    if (!currentProfilePlayer || !currentProfilePlayer.id) return;
    if (tradeState.active && tradeState.partnerId !== currentProfilePlayer.id) {
      addSystemMessage(t('tradeAlreadyActive'));
      return;
    }
    socket.emit('trade:request', { targetId: currentProfilePlayer.id });
    addSystemMessage(t('tradeInviteSent', { name: currentProfilePlayer.name || t('genericPlayer') }));
    sendTradeRequestBtn.disabled = true;
  });
}

// Accept/Reject friend request and teleport
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('acceptRequestBtn')) {
    const requestId = e.target.dataset.requestId;
    socket.emit('friends:acceptRequest', { requestId });
  } else if (e.target.classList.contains('rejectRequestBtn')) {
    const requestId = e.target.dataset.requestId;
    socket.emit('friends:rejectRequest', { requestId });
  } else if (e.target.classList.contains('removeFriendBtn')) {
    const friendId = e.target.dataset.friendId;
    socket.emit('friends:remove', { friendId });
  } else if (e.target.classList.contains('teleportToFriendBtn')) {
    const friendId = e.target.dataset.friendId;
    const friend = players[friendId];
    if (!friend) {
      addSystemMessage(t('friendOfflineMessage'));
      return;
    }
    
    // השתגר למיקום של החבר
    const tileX = friend.tileX || 0;
    const tileY = friend.tileY || 0;
    
    // שלח לשרת
    socket.emit('player:teleport', { tileX, tileY });
    
    // גם עדכן את המיקום המקומי (למניעת עיכוב)
    const me = players[myId];
    if (me) {
      me.tileX = tileX;
      me.tileY = tileY;
      
      // עדכן את מערכת התנועה החדשה
      const tilePos = tileToScreen(tileX, tileY);
      playerMovement.currentX = tilePos.x;
      playerMovement.currentY = tilePos.y;
      playerMovement.targetX = tilePos.x;
      playerMovement.targetY = tilePos.y;
      playerMovement.isMoving = false;
    }
    
    addSystemMessage(t('friendTeleportMessage', { name: friend.name || friend.username || t('genericFriend') }));
    closeFriendsPanel();
  }
});

if (tradeAddItemBtn) {
  tradeAddItemBtn.addEventListener('click', () => beginTradeBagSelection());
}
if (tradeConfirmBtn) {
  tradeConfirmBtn.addEventListener('click', () => {
    if (!tradeState.active || !tradeState.tradeId || tradeState.completed) return;
    socket.emit('trade:confirm', { tradeId: tradeState.tradeId });
  });
}
if (tradeCancelBtn) {
  tradeCancelBtn.addEventListener('click', () => {
    const shouldCancel = tradeState.active && !tradeState.completed;
    closeTradePanelUi(shouldCancel);
  });
}
if (closeTradePanelBtn) {
  closeTradePanelBtn.addEventListener('click', () => {
    const shouldCancel = tradeState.active && !tradeState.completed;
    closeTradePanelUi(shouldCancel);
  });
}
if (tradeInviteAccept) {
  tradeInviteAccept.addEventListener('click', () => {
    if (!pendingTradeInvite) return;
    socket.emit('trade:response', { fromId: pendingTradeInvite.fromId, accept: true });
    hideTradeInvite();
  });
}
if (tradeInviteReject) {
  tradeInviteReject.addEventListener('click', () => {
    if (!pendingTradeInvite) return;
    socket.emit('trade:response', { fromId: pendingTradeInvite.fromId, accept: false });
    hideTradeInvite();
  });
}

// Shop UI
function renderShopPanel() {
  shopPanel.innerHTML = '';
  const win = document.createElement('div');
  win.className = 'shopWindow';
  
  const header = document.createElement('div');
  header.className = 'shopHeader';
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = t('shopTitle');
  const close = document.createElement('button');
  close.className = 'closeBtn';
  close.type = 'button';
  close.textContent = '✕';
  close.addEventListener('click', () => closeShopPanel());
  header.appendChild(title); header.appendChild(close);
  
  const body = document.createElement('div');
  body.className = 'shopBody';

  // Tabs for shop categories
  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  const shopCategories = [
    { key: 'all', labelKey: 'shopTabAll' },
    { key: 'shirts', labelKey: 'shopTabShirts' },
    { key: 'pants', labelKey: 'shopTabPants' },
    { key: 'hair', labelKey: 'shopTabHair' },
    { key: 'accessories', labelKey: 'shopTabAccessories' }
  ];
  const activeShopFilter = currentShopFilter || 'all';
  shopCategories.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = t(cat.labelKey);
    btn.className = 'tabBtn' + (activeShopFilter === cat.key ? ' active' : '');
    btn.addEventListener('click', () => {
      currentShopFilter = cat.key;
      renderShopPanel();
    });
    tabs.appendChild(btn);
  });
  body.appendChild(tabs);

  const grid = document.createElement('div');
  grid.className = 'shopGrid';
  
  const me = players[myId];
  const myCoins = me ? (me.coins || 0) : 0;
  const myInv = me ? (me.inventory || []) : [];

  const filter = activeShopFilter;

  Object.keys(shopItems).forEach(id => {
    const item = shopItems[id];
    const cat = getItemCategory(item.slot, id);
    if (filter !== 'all' && filter !== cat) return;
    const owned = myInv.includes(id);
    const canAfford = myCoins >= item.cost;
    
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'shopCell';
    if (owned) cell.classList.add('owned');
    else if (!canAfford) cell.classList.add('cant-afford');
    
    let iconChar = '🛒';
    if (id === 'SpiderManMask') iconChar = '🕷️';
    else if (item.slot === 'hand') iconChar = '🗡️';
    else if (item.slot === 'offhand') iconChar = '🛡️';
    else if (item.slot === 'hat') iconChar = '⛑️';
    else if (item.slot === 'cape') iconChar = '🧣';
    else if (item.slot === 'shirt') iconChar = '👕';
    else if (item.slot === 'pants') iconChar = '👖';
    else if (item.slot === 'hair') iconChar = '💇';

    const icon = document.createElement('div'); icon.className = 'icon'; icon.textContent = iconChar;
    const name = document.createElement('div'); name.className = 'name'; name.textContent = getItemDisplayName(id, item.name);
    const price = document.createElement('div'); price.className = 'price'; 
    price.textContent = owned ? t('shopOwnedLabel') : t('shopPrice', { cost: item.cost });
    
    cell.appendChild(icon); cell.appendChild(name); cell.appendChild(price);
    
    cell.addEventListener('click', () => {
      if (owned) return;
      if (!canAfford) {
        addSystemMessage(t('shopNotEnoughCoins'));
        return;
      }
      // Optimistic update handled by server response usually, but we can emit immediately
      socket.emit('shop:buy', id);
    });
    
    grid.appendChild(cell);
  });
  
  body.appendChild(grid);
  win.appendChild(header); win.appendChild(body);
  shopPanel.appendChild(win);
}

function openShopPanel() {
  if (!shopPanel.classList.contains('open')) {
    renderShopPanel();
    shopPanel.classList.add('open');
    shopPanel.setAttribute('aria-hidden', 'false');
  }
}
function closeShopPanel() {
  shopPanel.classList.remove('open');
  shopPanel.setAttribute('aria-hidden', 'true');
}
function toggleShopPanel() {
  if (shopPanel.classList.contains('open')) closeShopPanel(); else openShopPanel();
}

if (shopBtn) {
  shopBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleShopPanel(); });
}
// סגור את החנות רק בלחיצה על הרקע הכהה (לא כשמשנים קטגוריות)
document.addEventListener('click', (e) => {
  if (shopPanel && e.target === shopPanel) closeShopPanel();
  if (spinWheelPanel && e.target === spinWheelPanel) closeSpinWheelPanel();
});

// Spin Wheel
const SPIN_WHEEL_PRIZES = [50, 100, 200, 300, 400, 500]; // Prize amounts
let isSpinning = false;
let wheelRotation = 0;

function renderSpinWheelPanel() {
  if (!spinWheelPanel) return;
  
  spinWheelPanel.innerHTML = '';
  
  const win = document.createElement('div');
  win.className = 'spinWheelWindow';
  
  const header = document.createElement('div');
  header.className = 'spinWheelHeader';
  
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = t('spinWheelTitle');
  
  const close = document.createElement('button');
  close.className = 'closeBtn';
  close.textContent = '✕';
  close.addEventListener('click', () => closeSpinWheelPanel());
  
  header.appendChild(title);
  header.appendChild(close);
  
  const container = document.createElement('div');
  container.className = 'spinWheelContainer';
  
  const canvas = document.createElement('canvas');
  canvas.className = 'wheelCanvas';
  canvas.width = 300;
  canvas.height = 300;
  canvas.id = 'spinWheelCanvas';
  
  const ctx = canvas.getContext('2d');
  drawWheel(ctx, 300, wheelRotation);
  
  const spinBtn = document.createElement('button');
  spinBtn.className = 'spinButton';
  spinBtn.textContent = t('spinButtonText');
  spinBtn.disabled = isSpinning;
  spinBtn.addEventListener('click', () => spinTheWheel(canvas, ctx, spinBtn));
  
  const resultMsg = document.createElement('div');
  resultMsg.className = 'resultMessage';
  resultMsg.textContent = t('spinHint');
  resultMsg.id = 'spinWheelResult';
  
  // Add spin counter display
  const spinCounter = document.createElement('div');
  spinCounter.className = 'spinCounter';
  spinCounter.id = 'spinWheelCounter';
  spinCounter.style.cssText = 'padding: 8px; background: #2a2f36; border-radius: 8px; text-align: center; font-size: 14px; color: #FFD700;';
  spinCounter.textContent = t('spinCounterLoading');
  
  container.appendChild(canvas);
  container.appendChild(spinCounter);
  container.appendChild(spinBtn);
  container.appendChild(resultMsg);
  
  win.appendChild(header);
  win.appendChild(container);
  spinWheelPanel.appendChild(win);
  
  // Request current spin status from SERVER (prevents speedhack)
  socket.emit('spinwheel:getStatus', {}, (status) => {
    if (status && typeof status.remaining === 'number') {
      updateSpinCounter(
        status.remaining,
        status.used || 0,
        status.isAdmin,
        status.cooldownUntil,
        status.timeRemaining,
        status.serverTime
      );
    }
  });
}

function drawWheel(ctx, size, rotation = 0) {
  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size / 2 - 4;
  const sliceAngle = (2 * Math.PI) / SPIN_WHEEL_PRIZES.length;
  
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);
  
  // Draw slices
  SPIN_WHEEL_PRIZES.forEach((prize, index) => {
    const startAngle = index * sliceAngle - Math.PI / 2;
    const endAngle = (index + 1) * sliceAngle - Math.PI / 2;
    
    // Alternate colors
    ctx.fillStyle = index % 2 === 0 ? '#FFD700' : '#FFA500';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fill();
    
    // Draw border
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Draw text
    ctx.save();
    ctx.fillStyle = '#111';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textAngle = startAngle + sliceAngle / 2;
    const textRadius = radius * 0.6;
    ctx.translate(
      Math.cos(textAngle) * textRadius,
      Math.sin(textAngle) * textRadius
    );
    ctx.rotate(textAngle + Math.PI / 2);
    ctx.fillText(`${prize} 🪙`, 0, 0);
    ctx.restore();
  });
  
  // Draw center circle
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFD700';
  ctx.lineWidth = 3;
  ctx.stroke();
  
  // Draw pointer
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#FF0000';
  ctx.beginPath();
  ctx.moveTo(centerX, 4);
  ctx.lineTo(centerX - 15, 30);
  ctx.lineTo(centerX + 15, 30);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function spinTheWheel(canvas, ctx, spinBtn) {
  if (isSpinning) return;
  
  isSpinning = true;
  spinBtn.disabled = true;
  canvas.classList.add('spinning');
  
  const resultMsg = document.getElementById('spinWheelResult');
  if (resultMsg) {
    resultMsg.textContent = t('spinSpinning');
  }
  
  // Request spin from server first (server will determine prize)
  socket.emit('spinwheel:request', {}, (response) => {
    if (!response || !response.success) {
      // Server rejected the spin
      isSpinning = false;
      spinBtn.disabled = false;
      canvas.classList.remove('spinning');
      
      if (resultMsg) {
        resultMsg.textContent = response.error || t('spinErrorUnavailable');
      }
      
      // Update spin counter with error status (SERVER time)
      if (response) {
        updateSpinCounter(
          response.remaining || 0,
          response.used || 0,
          false,
          response.cooldownUntil,
          response.timeRemaining,
          response.serverTime
        );
      }
      return;
    }
    
    // Server approved and determined the prize
    const prize = response.prize;
    const prizeIndex = SPIN_WHEEL_PRIZES.indexOf(prize);
    
    if (prizeIndex === -1) {
      // Invalid prize from server
      isSpinning = false;
      spinBtn.disabled = false;
      canvas.classList.remove('spinning');
      if (resultMsg) {
        resultMsg.textContent = t('spinErrorGeneric');
      }
      return;
    }
    
    // Random rotation (at least 5 full rotations + random)
    const spins = 5 + Math.random() * 5;
    const totalRotation = wheelRotation + spins * Math.PI * 2;
    
    // Calculate final rotation to land on selected prize
    const sliceAngle = (2 * Math.PI) / SPIN_WHEEL_PRIZES.length;
    const prizeCenterAngle = prizeIndex * sliceAngle + sliceAngle / 2 - Math.PI / 2;
    const finalRotation = totalRotation - (totalRotation % (Math.PI * 2)) + prizeCenterAngle + Math.PI * 2;
    
    // Animate
    const startRotation = wheelRotation;
    const duration = 3000; // 3 seconds
    const startTime = performance.now();
    
    function animate(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function (ease-out)
      const easeOut = 1 - Math.pow(1 - progress, 3);
      wheelRotation = startRotation + (finalRotation - startRotation) * easeOut;
      
      drawWheel(ctx, 300, wheelRotation);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // Animation complete - server already gave the prize
        isSpinning = false;
        spinBtn.disabled = false;
        canvas.classList.remove('spinning');
        
        if (resultMsg) {
          resultMsg.textContent = t('spinWinMessage', { prize });
        }
        
        // Update spin counter with new status (SERVER time)
        updateSpinCounter(
          response.remaining,
          response.used || 0,
          false,
          response.cooldownUntil,
          response.timeRemaining,
          response.serverTime
        );
      }
    }
    
    requestAnimationFrame(animate);
  });
}

function openSpinWheelPanel() {
  if (!spinWheelPanel.classList.contains('open')) {
    renderSpinWheelPanel();
    spinWheelPanel.classList.add('open');
    spinWheelPanel.setAttribute('aria-hidden', 'false');
  }
}

function closeSpinWheelPanel() {
  spinWheelPanel.classList.remove('open');
  spinWheelPanel.setAttribute('aria-hidden', 'true');
}

if (spinWheelBtn) {
  spinWheelBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openSpinWheelPanel();
  });
}

// ============================================
// מיני משחק אוברבורד (Overboard Mini Game)
// ============================================
let gameState = {
  isRunning: false,
  playerY: 0,
  playerVelocity: 0,
  previousPlayerY: 0, // מיקום קודם של השחקן לבדיקת התנגשות רציפה
  obstacles: [],
  coins: [],
  distance: 0,
  collectedCoins: 0,
  sentCoins: 0, // כמות המטבעות שכבר נשלחו לשרת
  gameSpeed: 3,
  animationFrame: null,
  lastCoinSaveTime: 0, // זמן שמירה אחרון של מטבעות
  lastObstacleTime: 0, // זמן יצירת מכשול אחרון
  gameStartTime: 0 // זמן התחלת המשחק
};

const GAME_CONFIG = {
  playerX: 100,
  groundY: 300,
  jumpPower: -17, // בינוני - קצת יותר מהרגיל (15) אבל לא יותר מדי (20)
  gravity: 0.8,
  obstacleSpawnRate: 0.03, // לא בשימוש יותר - משתמשים בזמן
  coinSpawnRate: 0.03,
  obstacleSpeed: 3,
  coinSpeed: 3,
  obstacleInterval: 6000, // מכשול כל 6 שניות (6000 מילישניות)
  coinValue: 50 // כל מטבע שווה 50 מטבעות
};

function initGame() {
  if (!gameCanvas || !gameCtx) return;
  
  const now = Date.now();
  const initialY = GAME_CONFIG.groundY;
  gameState = {
    isRunning: true,
    playerY: initialY,
    playerVelocity: 0,
    previousPlayerY: initialY, // שמור את המיקום הקודם
    obstacles: [],
    coins: [],
    distance: 0,
    collectedCoins: 0,
    sentCoins: 0, // כמות המטבעות שכבר נשלחו לשרת
    gameSpeed: 3,
    animationFrame: null,
    lastCoinSaveTime: now,
    lastObstacleTime: now, // התחל עם מכשול ראשון אחרי 6 שניות
    gameStartTime: now
  };
  
  // עדכון תצוגה
  updateGameUI();
  
  // התחל לולאת המשחק
  gameLoop();
}

function gameLoop() {
  if (!gameState.isRunning || !gameCanvas || !gameCtx) return;
  
  // עדכון משחק
  updateGame();
  
  // ציור
  drawGame();
  
  // המשך לולאה
  gameState.animationFrame = requestAnimationFrame(gameLoop);
}

function updateGame() {
  if (!gameState.isRunning) return;
  
  // עדכון מרחק
  gameState.distance += gameState.gameSpeed;
  
  // עדכון שחקן (פיזיקה)
  // שמור את המיקום הקודם לפני עדכון
  gameState.previousPlayerY = gameState.playerY;
  
  gameState.playerVelocity += GAME_CONFIG.gravity;
  gameState.playerY += gameState.playerVelocity;
  
  // בדיקת קרקע
  if (gameState.playerY >= GAME_CONFIG.groundY) {
    gameState.playerY = GAME_CONFIG.groundY;
    gameState.playerVelocity = 0;
  }
  
  // יצירת מכשולים - כל 6 שניות
  const now = Date.now();
  const timeSinceLastObstacle = now - gameState.lastObstacleTime;
  
  // אם עברו 6 שניות מאז המכשול האחרון, צור מכשול חדש
  if (timeSinceLastObstacle >= GAME_CONFIG.obstacleInterval) {
    const obstacle = {
      x: gameCanvas.width,
      y: GAME_CONFIG.groundY - 30,
      width: 30,
      height: 30
    };
    gameState.obstacles.push(obstacle);
    gameState.lastObstacleTime = now; // עדכן את הזמן של המכשול האחרון
  }
  
  // יצירת מטבעות - קצת למעלה (לא למטה)
  if (Math.random() < GAME_CONFIG.coinSpawnRate) {
    gameState.coins.push({
      x: gameCanvas.width,
      y: GAME_CONFIG.groundY - 120 + Math.random() * 80, // בין 120-200 פיקסלים מהקרקע (למעלה)
      radius: 10,
      collected: false,
      value: GAME_CONFIG.coinValue // כל מטבע שווה 50
    });
  }
  
  // עדכון מכשולים
  for (let i = gameState.obstacles.length - 1; i >= 0; i--) {
    const obs = gameState.obstacles[i];
    const previousObsX = obs.x; // שמור את המיקום הקודם של המכשול
    obs.x -= gameState.gameSpeed;
    
    // בדיקת התנגשות משופרת - בודק גם את המסלול בין המיקום הקודם לנוכחי
    // זה חשוב במהירויות גבוהות כדי לא לדלג על מכשולים
    const playerWidth = 30;
    const playerHeight = 43; // גובה מלא של השחקן (30 ראש+גוף + 13 גלגלים)
    const playerX = GAME_CONFIG.playerX;
    
    // חשב את ה-Y הנכון של אזור ההתנגשות
    // השחקן מצויר ב-playerY, אבל אזור ההתנגשות צריך להיות מהראש (playerY - 30) עד הגלגלים (playerY + 13)
    const playerCollisionY = gameState.playerY - 30; // התחל מהראש
    const playerCollisionHeight = playerHeight; // 43 פיקסלים כולל גלגלים
    
    // בדוק התנגשות במיקום הנוכחי
    if (checkCollision(playerX - playerWidth/2, playerCollisionY, playerWidth, playerCollisionHeight, obs.x, obs.y, obs.width, obs.height)) {
      endGame();
      return;
    }
    
    // בדוק התנגשות במיקום הקודם (אם השחקן זז)
    if (gameState.previousPlayerY !== gameState.playerY) {
      const previousPlayerCollisionY = gameState.previousPlayerY - 30;
      if (checkCollision(playerX - playerWidth/2, previousPlayerCollisionY, playerWidth, playerCollisionHeight, obs.x, obs.y, obs.width, obs.height)) {
        endGame();
        return;
      }
    }
    
    // בדוק התנגשות במסלול - בדוק גם את המיקום הקודם של המכשול
    // זה חשוב כשהמהירות גבוהה והמכשול זז מהר
    if (checkCollision(playerX - playerWidth/2, playerCollisionY, playerWidth, playerCollisionHeight, previousObsX, obs.y, obs.width, obs.height)) {
      endGame();
      return;
    }
    
    // בדוק התנגשות גם עם אזור מורחב של המכשול (לפיצוי על מהירות גבוהה)
    const expandedWidth = obs.width + gameState.gameSpeed * 2; // הרחב את רוחב המכשול
    const expandedHeight = obs.height + Math.abs(gameState.playerVelocity) * 2; // הרחב את גובה המכשול
    if (checkCollision(playerX - playerWidth/2, playerCollisionY, playerWidth, playerCollisionHeight, obs.x - gameState.gameSpeed, obs.y, expandedWidth, expandedHeight)) {
      endGame();
      return;
    }
    
    // בדיקה נוספת: אם השחקן עובר דרך המכשול מבחינת X (גם אם לא נוגע ב-Y)
    // זה חשוב כדי למנוע מעבר דרך מכשול בלי לקפוץ
    const playerLeft = playerX - playerWidth/2;
    const playerRight = playerX + playerWidth/2;
    const obsLeft = obs.x;
    const obsRight = obs.x + obs.width;
    
    // אם השחקן חופף את המכשול מבחינת X
    if (playerRight > obsLeft && playerLeft < obsRight) {
      // בדוק אם השחקן בתוך או מעל המכשול מבחינת Y
      const playerTop = playerCollisionY;
      const playerBottom = playerCollisionY + playerCollisionHeight;
      const obsTop = obs.y;
      const obsBottom = obs.y + obs.height;
      
      // אם השחקן חופף את המכשול מבחינת Y (גם אם רק חלקית)
      if (playerBottom > obsTop && playerTop < obsBottom) {
        endGame();
        return;
      }
    }
    
    // הסרת מכשולים שיצאו מהמסך
    if (obs.x + obs.width < 0) {
      gameState.obstacles.splice(i, 1);
    }
  }
  
  // עדכון מטבעות
  for (let i = gameState.coins.length - 1; i >= 0; i--) {
    const coin = gameState.coins[i];
    coin.x -= gameState.gameSpeed;
    
    // בדיקת איסוף מטבע
    if (!coin.collected) {
      const dx = GAME_CONFIG.playerX - coin.x;
      const dy = gameState.playerY - coin.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < 30) {
        coin.collected = true;
        gameState.collectedCoins += coin.value || GAME_CONFIG.coinValue; // כל מטבע = 50
        updateGameUI();
        
        // שלח מטבעות לשרת מיד כשהם נאספים (למניעת אובדן אם מתנתקים)
        saveCoinsToServer();
      }
    }
    
    // הסרת מטבעות שיצאו מהמסך
    if (coin.x + coin.radius < 0) {
      gameState.coins.splice(i, 1);
    }
  }
  
  // עדכון מהירות (הגדלה עם הזמן)
  gameState.gameSpeed = 3 + Math.floor(gameState.distance / 1000) * 0.5;
  
  // שמירת מטבעות לשרת באופן תקופתי (כל 3 שניות) למניעת אובדן
  const currentTime = Date.now();
  if (currentTime - gameState.lastCoinSaveTime > 3000) { // כל 3 שניות
    saveCoinsToServer();
    gameState.lastCoinSaveTime = currentTime;
  }
}

// פונקציה לשמירת מטבעות לשרת
function saveCoinsToServer() {
  // גם אם המשחק לא רץ, נסה לשמור מטבעות שנשארו
  const isGameRunning = gameState.isRunning;
  
  // חשב כמה מטבעות חדשים יש (שעדיין לא נשלחו)
  const newCoins = gameState.collectedCoins - gameState.sentCoins;
  
  if (newCoins > 0) {
    const me = players[myId];
    if (me && socket && socket.connected) {
      // שמור גם ב-localStorage לפני שליחה (למקרה של התנתקות)
      try {
        const existingPending = parseInt(localStorage.getItem('pendingGameCoins') || '0', 10);
        localStorage.setItem('pendingGameCoins', (existingPending + newCoins).toString());
        localStorage.setItem('lastGameCoinsSaveTime', Date.now().toString());
      } catch (e) {
        console.error('שגיאה בשמירת מטבעות ב-localStorage:', e);
      }
      
      // שלח את המטבעות החדשים לשרת
      socket.emit('game:addCoins', { coins: newCoins }, (response) => {
        if (response && response.success) {
          // עדכן את כמות המטבעות שנשלחו - חשוב לעשות זאת לפני כל דבר אחר
          gameState.sentCoins = gameState.collectedCoins;
          // עדכון מיידי במשחק
          me.coins = (me.coins || 0) + newCoins;
          updateScoreDisplay();
          
          // נקה את localStorage רק אחרי שהשרת מאשר - כך אם מתנתקים לפני אישור, המטבעות נשמרים
          try {
            // בדוק כמה מטבעות יש ב-localStorage
            const pendingInStorage = parseInt(localStorage.getItem('pendingGameCoins') || '0', 10);
            // אם יש יותר מטבעות ב-localStorage מאשר newCoins, זה אומר שיש מטבעות נוספים
            // אם יש בדיוק newCoins או פחות, נקה את localStorage
            if (pendingInStorage <= newCoins) {
              localStorage.removeItem('pendingGameCoins');
              localStorage.removeItem('lastGameCoinsSaveTime');
            } else {
              // יש עוד מטבעות - שמור רק את אלה שלא נשלחו
              localStorage.setItem('pendingGameCoins', (pendingInStorage - newCoins).toString());
            }
          } catch (e) {}
        } else {
          // אם השרת לא אישר, המטבעות כבר ב-localStorage
          console.warn('השרת לא אישר את המטבעות, נשמרו ב-localStorage');
        }
      });
    } else {
      // אם לא מחובר, שמור ב-localStorage
      try {
        const existingPending = parseInt(localStorage.getItem('pendingGameCoins') || '0', 10);
        localStorage.setItem('pendingGameCoins', (existingPending + newCoins).toString());
        localStorage.setItem('lastGameCoinsSaveTime', Date.now().toString());
        // עדכן את sentCoins כדי שלא יישלחו שוב מהמשחק
        gameState.sentCoins = gameState.collectedCoins;
      } catch (e) {
        console.error('שגיאה בשמירת מטבעות ב-localStorage:', e);
      }
    }
  }
}

function drawGame() {
  if (!gameCtx || !gameCanvas) return;
  
  // ניקוי
  gameCtx.fillStyle = '#1a1a1a';
  gameCtx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
  
  // ציור קרקע
  gameCtx.fillStyle = '#4a4a4a';
  gameCtx.fillRect(0, GAME_CONFIG.groundY, gameCanvas.width, gameCanvas.height - GAME_CONFIG.groundY);
  
  // ציור שחקן עם אוברבורד
  const playerX = GAME_CONFIG.playerX;
  const playerY = gameState.playerY;
  const isJumping = playerY < GAME_CONFIG.groundY;
  
  // שמור את המצב הנוכחי
  gameCtx.save();
  
  // הזז את נקודת הציור למיקום השחקן
  gameCtx.translate(playerX, playerY);
  
  // ציור אוברבורד (מתחת לרגליים)
  gameCtx.fillStyle = '#8B4513'; // חום - עץ
  gameCtx.fillRect(-20, 5, 40, 8); // לוח האוברבורד
  
  // גלגלים
  gameCtx.fillStyle = '#333333'; // שחור
  gameCtx.beginPath();
  gameCtx.arc(-12, 13, 4, 0, Math.PI * 2); // גלגל שמאלי
  gameCtx.fill();
  gameCtx.beginPath();
  gameCtx.arc(12, 13, 4, 0, Math.PI * 2); // גלגל ימני
  gameCtx.fill();
  
  // ציור רגליים
  gameCtx.fillStyle = '#2E7D32'; // ירוק כהה - מכנסיים
  if (isJumping) {
    // בזמן קפיצה - רגליים מכופפות
    gameCtx.fillRect(-4, -5, 3, 8);
    gameCtx.fillRect(1, -5, 3, 8);
  } else {
    // על הקרקע - רגליים ישרות
    gameCtx.fillRect(-4, -5, 3, 10);
    gameCtx.fillRect(1, -5, 3, 10);
  }
  
  // ציור גוף
  gameCtx.fillStyle = '#4CAF50'; // ירוק - חולצה
  gameCtx.fillRect(-8, -20, 16, 15);
  
  // ציור ראש
  gameCtx.fillStyle = '#FFDBAC'; // עור
  gameCtx.beginPath();
  gameCtx.arc(0, -30, 8, 0, Math.PI * 2);
  gameCtx.fill();
  
  // עיניים
  gameCtx.fillStyle = '#000000';
  gameCtx.fillRect(-3, -32, 2, 2);
  gameCtx.fillRect(1, -32, 2, 2);
  
  // שיער
  gameCtx.fillStyle = '#654321'; // חום
  gameCtx.fillRect(-9, -38, 18, 6);
  
  // שחזר את המצב
  gameCtx.restore();
  
  // ציור מכשולים - גדר צהובה
  for (const obs of gameState.obstacles) {
    gameCtx.save();
    gameCtx.translate(obs.x, obs.y);
    
    // צבע צהוב לגדר
    gameCtx.fillStyle = '#FFD700'; // צהוב זהב
    gameCtx.strokeStyle = '#FFA500'; // כתום לקצוות
    gameCtx.lineWidth = 2;
    
    // מוטות אנכיים
    const poleCount = 4;
    const poleSpacing = obs.width / (poleCount + 1);
    for (let i = 1; i <= poleCount; i++) {
      const poleX = i * poleSpacing;
      // מוט אנכי
      gameCtx.fillRect(poleX - 2, 0, 4, obs.height);
      gameCtx.strokeRect(poleX - 2, 0, 4, obs.height);
    }
    
    // קוים אופקיים (2-3 קוים)
    const horizontalLines = 3;
    const lineSpacing = obs.height / (horizontalLines + 1);
    for (let i = 1; i <= horizontalLines; i++) {
      const lineY = i * lineSpacing;
      gameCtx.fillRect(0, lineY - 2, obs.width, 4);
      gameCtx.strokeRect(0, lineY - 2, obs.width, 4);
    }
    
    // בסיס הגדר (למטה)
    gameCtx.fillRect(0, obs.height - 4, obs.width, 4);
    gameCtx.strokeRect(0, obs.height - 4, obs.width, 4);
    
    gameCtx.restore();
  }
  
  // ציור מטבעות
  for (const coin of gameState.coins) {
    if (!coin.collected) {
      gameCtx.fillStyle = '#FFD700';
      gameCtx.beginPath();
      gameCtx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
      gameCtx.fill();
      gameCtx.strokeStyle = '#FFA500';
      gameCtx.lineWidth = 2;
      gameCtx.stroke();
    }
  }
}

function checkCollision(x1, y1, w1, h1, x2, y2, w2, h2) {
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

function jump() {
  if (!gameState.isRunning) return;
  if (gameState.playerY >= GAME_CONFIG.groundY - 1) {
    gameState.playerVelocity = GAME_CONFIG.jumpPower;
  }
}

function endGame() {
  // אם המשחק כבר לא רץ, אל תעשה כלום (אלא אם יש מטבעות לשמור)
  if (!gameState.isRunning && gameState.collectedCoins === 0) return;
  
  gameState.isRunning = false;
  if (gameState.animationFrame) {
    cancelAnimationFrame(gameState.animationFrame);
  }
  
  // שמור את כל המטבעות שנשארו (אם יש כאלה שלא נשלחו)
  // קרא ל-saveCoinsToServer שיטפל גם במצב של התנתקות
  saveCoinsToServer();
  
  // הצגת תוצאות רק אם יש מטבעות
  if (gameState.collectedCoins > 0) {
    showGameResult();
  }
}

function showGameResult() {
  const resultEl = document.getElementById('gameResult');
  const resultCoinsEl = document.getElementById('resultCoins');
  if (resultEl && resultCoinsEl) {
    // הודעה: "מזל טוב קיבלת X מטבעות"
    resultCoinsEl.textContent = gameState.collectedCoins;
    resultEl.style.display = 'block';
  }
}

function closeGameResult() {
  const resultEl = document.getElementById('gameResult');
  if (resultEl) {
    resultEl.style.display = 'none';
  }
}

function updateGameUI() {
  const coinsEl = document.getElementById('gameCoins');
  const distanceEl = document.getElementById('gameDistance');
  if (coinsEl) coinsEl.textContent = gameState.collectedCoins;
  if (distanceEl) distanceEl.textContent = Math.floor(gameState.distance);
}

function openGamePanel() {
  if (!gamePanel) return;
  gamePanel.classList.add('open');
  gamePanel.setAttribute('aria-hidden', 'false');
  initGame();
}

function closeGamePanel() {
  if (!gamePanel) return;
  
  // אם המשחק רץ, שמור את המטבעות לפני סגירה
  if (gameState.isRunning && gameState.collectedCoins > 0) {
    // שמור את כל המטבעות - קרא ל-saveCoinsToServer
    saveCoinsToServer();
    // סיים את המשחק כדי להציג תוצאות
    endGame();
    // אל תסגור את הפאנל - תן למשתמש לראות את התוצאות
    return;
  }
  
  gameState.isRunning = false;
  if (gameState.animationFrame) {
    cancelAnimationFrame(gameState.animationFrame);
  }
  gamePanel.classList.remove('open');
  gamePanel.setAttribute('aria-hidden', 'true');
  closeGameResult();
  
  // איפוס מצב המשחק
  gameState.collectedCoins = 0;
  gameState.sentCoins = 0;
  gameState.distance = 0;
}

// Event listeners
if (gameBtn) {
  gameBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openGamePanel();
  });
}

const closeGameBtn = document.getElementById('closeGame');
if (closeGameBtn) {
  closeGameBtn.addEventListener('click', () => closeGamePanel());
}

const gameJumpBtn = document.getElementById('gameJumpBtn');
if (gameJumpBtn) {
  gameJumpBtn.addEventListener('click', () => jump());
}

const gameEndBtn = document.getElementById('gameEndBtn');
if (gameEndBtn) {
  gameEndBtn.addEventListener('click', () => endGame());
}

const closeGameResultBtn = document.getElementById('closeGameResult');
if (closeGameResultBtn) {
  closeGameResultBtn.addEventListener('click', () => {
    closeGameResult();
    // אחרי סגירת התוצאות, סגור את הפאנל
    if (gamePanel) {
      gamePanel.classList.remove('open');
      gamePanel.setAttribute('aria-hidden', 'true');
      // איפוס מצב המשחק
      gameState.collectedCoins = 0;
      gameState.sentCoins = 0;
      gameState.distance = 0;
    }
  });
}

// קפיצה עם מקש Space
document.addEventListener('keydown', (e) => {
  if (gamePanel && gamePanel.classList.contains('open')) {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      jump();
    }
  }
});

// קפיצה עם לחיצת עכבר על הקנבס
if (gameCanvas) {
  gameCanvas.addEventListener('click', (e) => {
    if (gamePanel && gamePanel.classList.contains('open') && gameState.isRunning) {
      e.preventDefault();
      jump();
    }
  });
}

// סגירת פאנל רק בלחיצה על כפתור X (לא בלחיצה מחוץ למשחק)
// הוסר: סגירה בלחיצה על הרקע - רק כפתור X סוגר את המשחק

// שמירת מטבעות לפני סגירת הדפדפן
window.addEventListener('beforeunload', () => {
  // שמור את כל המטבעות שלא נשלחו
  saveCoinsToServer();
});

// מונה של הודעות בהיסטוריה
let messageCount = 0;

function refreshChatToggleLabel() {
  if (!chatToggleBtn) return;
  const baseText = chatEl && chatEl.classList.contains('history-open') ? t('chatToggleClose') : t('chatToggle');
  if (messageCount > 0) {
    chatToggleBtn.textContent = `${baseText} (${messageCount})`;
  } else {
    chatToggleBtn.textContent = baseText;
  }
}

// עדכון מונה ההודעות ליד כפתור ההיסטוריה
function updateMessageCount() {
  if (chatToggleBtn) {
    refreshChatToggleLabel();
  }
}

// Toggle history overlay
chatToggleBtn.addEventListener('click', () => {
  const open = chatEl.classList.toggle('history-open');
  chatToggleBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    // scroll to bottom when opening
    messagesEl.scrollTop = messagesEl.scrollHeight;
    messagesEl.setAttribute('aria-hidden', 'false');
    // איפוס המונה כשפותחים את ההיסטוריה
    messageCount = 0;
  } else {
    messagesEl.setAttribute('aria-hidden', 'true');
  }
  updateMessageCount();
});

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (text) socket.emit('chat:message', text);
  chatInput.value = '';
});

// Handle chat error messages (like mute notification)
socket.on('chat:error', (data) => {
  if (data && data.message) {
    addSystemMessage(data.message, '#ff6666');
  }
});

socket.on('chat:message', (m) => {
  const div = document.createElement('div');
  div.className = 'msg';
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = m.name + ':';
  const text = document.createElement('span');
  text.textContent = ' ' + m.text;
  div.appendChild(name);
  div.appendChild(text);
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  
  // עדכן את מונה ההודעות רק אם ההיסטוריה סגורה
  if (!chatEl || !chatEl.classList.contains('history-open')) {
    messageCount++;
    updateMessageCount();
  }
  
  // show bubble above the speaking player for a few seconds
  // נשתמש ב-performance.now כדי שיהיה תואם לזמן ב-draw()
  bubbles[m.id] = { text: String(m.text || '').slice(0, 200), ts: performance.now() };
});

// Profile System
let currentProfilePlayer = null;

// Calculate level based on coins (level = floor(coins / 100) + 1)
function calculateLevel(coins) {
  return Math.floor((coins || 0) / 100) + 1;
}

// Open profile for a player
function openProfile(player) {
  if (!player || !profilePanel) return;
  
  currentProfilePlayer = player;
  
  // Update profile info
  if (profileName) profileName.textContent = player.name || player.username || t('genericPlayer');
  const level = calculateLevel(player.coins);
  if (profileLevel) profileLevel.textContent = t('profileLevelLabel', { level });
  
  // Update status
  const status = player.status || '';
  const isMyProfile = player.id === myId;
  
  if (profileStatus) {
    profileStatus.textContent = status || t('profileStatusEmpty');
    profileStatus.style.display = isMyProfile ? 'none' : 'block'; // Hide status text if editing own profile
  }
  if (profileStatusInput) {
    profileStatusInput.style.display = isMyProfile ? 'block' : 'none'; // Show input if own profile
    profileStatusInput.value = status;
  }
  
  // Show/hide edit button (only for own profile)
  if (editStatusBtn) {
    if (isMyProfile) {
      editStatusBtn.style.display = 'block';
      editStatusBtn.textContent = status ? t('editStatusButton') : t('addStatusButton');
    } else {
      editStatusBtn.style.display = 'none';
    }
  }
  
  // Show/hide wall post input (allow posting on own profile too)
  if (wallPostInput && wallPostBtn) {
    wallPostInput.style.display = 'block';
    wallPostBtn.style.display = 'block';
  }
  
  // Show/hide friend request button (only for other players)
  if (profileFriendsSection && sendFriendRequestBtn) {
    if (isMyProfile) {
      profileFriendsSection.style.display = 'none';
    } else {
      profileFriendsSection.style.display = 'block';
      // בדוק אם כבר חבר או שיש בקשה
      updateFriendRequestButton(player);
      updateTradeButton(player);
    }
  }
  
  // Draw avatar
  drawProfileAvatar(player);
  
  // Load wall posts
  loadProfileWall(player);
  
  // Open panel
  profilePanel.classList.add('open');
  profilePanel.setAttribute('aria-hidden', 'false');
}

// Draw player avatar in profile
function drawProfileAvatar(player) {
  if (!profileAvatar || !player) return;
  
  const profileCtx = profileAvatar.getContext('2d');
  profileCtx.clearRect(0, 0, profileAvatar.width, profileAvatar.height);
  
  // Draw character centered using the profile context directly
  const centerX = profileAvatar.width / 2;
  const centerY = profileAvatar.height - 20; // Bottom of canvas
  
  // Use drawHumanoidOld with the profile context
  profileCtx.save();
  profileCtx.translate(centerX, centerY);
  drawHumanoidOld(0, 0, false, player.color || '#3b6cff', 0, 0, 2.5, player.clothes || {}, profileCtx);
  profileCtx.restore();
}

// Load wall posts
function loadProfileWall(player) {
  if (!profileWall || !player) return;
  
  profileWall.innerHTML = '';
  
  const wallPosts = player.wallPosts || [];
  
  if (wallPosts.length === 0) {
    const empty = document.createElement('div');
    empty.textContent = t('wallEmpty');
    empty.style.color = '#888';
    empty.style.textAlign = 'center';
    empty.style.padding = '20px';
    profileWall.appendChild(empty);
    return;
  }
  
  // Sort by time (newest first)
  const sortedPosts = [...wallPosts].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  
  sortedPosts.forEach((post, index) => {
    const postDiv = document.createElement('div');
    postDiv.className = 'wallPost';
    postDiv.setAttribute('data-post-index', index);
    
    const postHeader = document.createElement('div');
    postHeader.style.display = 'flex';
    postHeader.style.justifyContent = 'space-between';
    postHeader.style.alignItems = 'center';
    postHeader.style.marginBottom = '5px';
    
    const author = document.createElement('div');
    author.className = 'wallPostAuthor';
    author.textContent = post.author || t('genericPlayer');
    postHeader.appendChild(author);
    
    // Add delete button for admins - check both global isAdmin and me.isAdmin
    const me = players[myId];
    const isUserAdmin = (me && me.isAdmin) || isAdmin; // Check both sources
    if (isUserAdmin) {
      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = '✕';
      deleteBtn.className = 'wallPostDeleteBtn';
      deleteBtn.style.cssText = 'background: #c00; color: white; border: none; border-radius: 3px; padding: 2px 6px; cursor: pointer; font-size: 12px;';
      deleteBtn.title = t('deleteWallPost');
      deleteBtn.addEventListener('click', () => {
        if (confirm(t('confirmDeleteWallPost'))) {
          console.log('Deleting post:', { targetId: player.id, postTimestamp: post.timestamp, postIndex: index });
          socket.emit('profile:deleteWallPost', {
            targetId: player.id,
            postIndex: index,
            postTimestamp: post.timestamp
          });
        }
      });
      postHeader.appendChild(deleteBtn);
    }
    
    postDiv.appendChild(postHeader);
    
    const text = document.createElement('div');
    text.className = 'wallPostText';
    text.textContent = post.text || '';
    postDiv.appendChild(text);
    
    if (post.timestamp) {
      const time = document.createElement('div');
      time.className = 'wallPostTime';
      const date = new Date(post.timestamp);
      time.textContent = date.toLocaleString('he-IL');
      postDiv.appendChild(time);
    }
    
    profileWall.appendChild(postDiv);
  });
}

// Close profile
function closeProfilePanel() {
  if (profilePanel) {
    profilePanel.classList.remove('open');
    profilePanel.setAttribute('aria-hidden', 'true');
  }
  currentProfilePlayer = null;
}

// Event listeners for profile
if (closeProfile) {
  closeProfile.addEventListener('click', closeProfilePanel);
}

if (editStatusBtn && profileStatusInput && profileStatus) {
  editStatusBtn.addEventListener('click', () => {
    if (profileStatusInput.style.display === 'none') {
      // Switch to edit mode
      profileStatus.style.display = 'none';
      profileStatusInput.style.display = 'block';
      profileStatusInput.focus();
      editStatusBtn.textContent = t('saveButton');
    } else {
      // Save status
      const newStatus = profileStatusInput.value.trim();
      if (currentProfilePlayer && currentProfilePlayer.id === myId) {
        socket.emit('profile:updateStatus', { status: newStatus });
        if (profileStatus) {
          profileStatus.textContent = newStatus || t('profileStatusEmpty');
          profileStatus.style.display = 'block';
        }
        profileStatusInput.style.display = 'none';
        editStatusBtn.textContent = t('editStatusButton');
      }
    }
  });
}

if (wallPostBtn && wallPostInput) {
  wallPostBtn.addEventListener('click', () => {
    const text = wallPostInput.value.trim();
    if (text && currentProfilePlayer) {
      socket.emit('profile:addWallPost', { targetId: currentProfilePlayer.id, text });
      wallPostInput.value = '';
    }
  });
  
  wallPostInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      wallPostBtn.click();
    }
  });
}

// Close profile when clicking outside
document.addEventListener('click', (e) => {
  if (profilePanel && profilePanel.classList.contains('open') && !profilePanel.contains(e.target)) {
    closeProfilePanel();
  }
});

// Socket events for profile
socket.on('profile:updated', (data) => {
  if (data && data.playerId) {
    const player = players[data.playerId];
    if (player) {
      if (data.status !== undefined) player.status = data.status;
      if (data.wallPosts) {
        player.wallPosts = data.wallPosts;
        // Force update the wall display if profile is open
        if (currentProfilePlayer && currentProfilePlayer.id === data.playerId) {
          loadProfileWall(player);
        }
      }
      if (data.level !== undefined) player.level = data.level;
      
      // Update profile if it's currently open
      if (currentProfilePlayer && currentProfilePlayer.id === data.playerId) {
        // Update the current profile player reference
        currentProfilePlayer = player;
        // Reload the wall to show updated posts
        loadProfileWall(player);
      }
    }
  }
});

// Name input - save automatically on change
nameInput.addEventListener('input', () => {
  const n = nameInput.value.trim() || t('genericPlayer');
  socket.emit('player:updateName', n);
});

// Socket events
socket.on('connect', () => {
  setStatusText('statusConnected');
  
  // בדוק אם יש מטבעות שלא נשלחו ב-localStorage ושלח אותם
  // חשוב: רק אחרי שהשחקן מתחבר (ב-init)
  // לא נשלח כאן כדי למנוע כפילות
  
  // נסה להתחבר אוטומטית לפי משתמש שנשמר בדפדפן
  tryAutoLogin();
});

socket.on('disconnect', () => {
  setStatusText('statusDisconnected');
  updateOnlineCount(0);
  
  // שמור מטבעות לפני התנתקות רק אם יש מטבעות שלא נשלחו
  // חשוב: לא לשמור אם כבר נשלחו (sentCoins === collectedCoins)
  if (gameState.collectedCoins > gameState.sentCoins) {
    saveCoinsToServer();
    // המתן קצת לפני ניקוי כדי שהבקשה תישלח
    setTimeout(() => {
      // נקה את gameState כדי למנוע שליחה כפולה
      // אבל שמור את collectedCoins ו-sentCoins כדי שנוכל לשלוח מ-localStorage אחר כך
      // gameState.isRunning = false; // כבר לא רץ
    }, 100);
  } else {
    // אם כל המטבעות נשלחו, נקה את gameState
    gameState.collectedCoins = 0;
    gameState.sentCoins = 0;
  }
  
  // Return to login screen on disconnect (including speedhack detection)
  const loginOverlay = document.getElementById('loginOverlay');
  if (loginOverlay) {
    loginOverlay.style.display = 'flex';
  }
  const gameContainer = document.getElementById('gameContainer');
  if (gameContainer) {
    gameContainer.style.display = 'none';
  }
});

// Handle speedhack detection message from server
socket.on('speedhack:detected', (data) => {
  alert(data.message || t('speedhackDetected'));
  
  // Return to login screen
  const loginOverlay = document.getElementById('loginOverlay');
  if (loginOverlay) {
    loginOverlay.style.display = 'flex';
  }
  const gameContainer = document.getElementById('gameContainer');
  if (gameContainer) {
    gameContainer.style.display = 'none';
  }
  
  // Disconnect socket
  socket.disconnect();
});

// Track last init time to prevent speedhack duplicate players
let lastInitTime = 0;
const MIN_INIT_INTERVAL = 1000; // Minimum 1 second between init calls

socket.on('init', (state) => {
  // Prevent speedhack - rate limit init calls
  const now = Date.now();
  if (now - lastInitTime < MIN_INIT_INTERVAL && lastInitTime > 0) {
    // Too soon since last init - ignore to prevent duplicate players
    return;
  }
  lastInitTime = now;
  
  myId = state.id;
  shopItems = state.shopItems || {};
  collectibleTypes = state.collectibleTypes || {};
  
  // Clear existing players first to prevent duplicates (anti-speedhack)
  const existingPlayerIds = new Set(Object.keys(players));
  
  // Initialize all players' positions from server state
  if (state.players) {
    // First, clear players that are not in server state
    Object.keys(players).forEach(id => {
      if (!state.players[id]) {
        delete players[id];
        delete lastPos[id];
        delete renderPos[id];
        delete lastAngle[id];
        delete walkPhase[id];
      }
    });
    
    // Then update/create players from server state
    Object.keys(state.players).forEach(id => {
      const p = state.players[id];
      if (!players[id]) {
        // New player - create it
        players[id] = p;
      } else {
        // Existing player - update it (don't create duplicate)
        Object.assign(players[id], p);
      }
      
      const tileX = p.tileX || 0;
      const tileY = p.tileY || 0;
      const { x, y } = tileToScreen(tileX, tileY);
      lastPos[id] = { x, y };
      renderPos[id] = { x, y };
      lastAngle[id] = 0;
      walkPhase[id] = 0;
      
      // אתחול מערכת תנועה חדשה לשחקן שלי
      if (id === myId) {
        playerMovement.currentX = x;
        playerMovement.currentY = y;
        playerMovement.targetX = x;
        playerMovement.targetY = y;
        playerMovement.velocityX = 0;
        playerMovement.velocityY = 0;
        playerMovement.isMoving = false;
        playerMovement.animationState = 'IDLE';
        playerMovement.animationFrame = 0;
        playerMovement.animationTime = 0;
      }
    });
  } else {
    // Fallback - initialize existing players
    Object.keys(players).forEach(id => {
      const tileX = players[id].tileX;
      const tileY = players[id].tileY;
      const { x, y } = tileToScreen(tileX, tileY);
      lastPos[id] = { x, y };
      renderPos[id] = { x, y };
      lastAngle[id] = 0;
      walkPhase[id] = 0;
    });
  }
  
  // בדוק אם יש מטבעות שלא נשלחו ב-localStorage ושלח אותם
  // חשוב: רק פעם אחת אחרי שהשחקן מתחבר
  try {
    const pendingCoins = parseInt(localStorage.getItem('pendingGameCoins') || '0', 10);
    if (pendingCoins > 0) {
      // נסה לשלוח את המטבעות (אם השחקן כבר מוגדר)
      setTimeout(() => {
        const me = players[myId];
        if (me && socket && socket.connected) {
          // שלח את כל המטבעות מ-localStorage
          socket.emit('game:addCoins', { coins: pendingCoins }, (response) => {
            if (response && response.success) {
              // נקה את localStorage רק אחרי אישור מהשרת
              localStorage.removeItem('pendingGameCoins');
              localStorage.removeItem('lastGameCoinsSaveTime');
              console.log('מטבעות שנשמרו ב-localStorage נשלחו לשרת:', pendingCoins);
            } else {
              // אם השרת לא אישר, המטבעות נשארים ב-localStorage
              console.warn('השרת לא אישר את המטבעות, נשארו ב-localStorage');
            }
          });
        }
      }, 1500); // המתן 1.5 שניות כדי שהשחקן יתחבר
    }
  } catch (e) {
    console.error('שגיאה בשליחת מטבעות מ-localStorage:', e);
  }
  
  // Initialize camera to center on my player
  const me = players[myId];
  if (me) {
    const tileX = typeof me.tileX === 'number' ? me.tileX : Math.floor(ROOM_WIDTH / 2);
    const tileY = typeof me.tileY === 'number' ? me.tileY : Math.floor(ROOM_HEIGHT / 2);
    const { x, y } = tileToScreen(tileX, tileY);
    CAMERA.x = x;
    CAMERA.y = y;
  }
  if (state.collectibles) {
    Object.keys(state.collectibles).forEach(id => {
      collectibles[id] = state.collectibles[id];
    });
  }
  if (state.leaderboard) {
    leaderboard = state.leaderboard;
    updateLeaderboard();
  }

  // קבל הרשאת מנהל מהשרת (אם המשתמש הנוכחי הוא אחד המנהלים)
  if (typeof state.isAdmin === 'boolean') {
    isAdmin = state.isAdmin;
    updateAdminUi();
  } else {
    isAdmin = false;
    updateAdminUi();
  }
  setStatusText('statusConnected');
  updateOnlineCount(Object.keys(players).length);
  updateScoreDisplay();
  if (isAdmin) renderAdminPanel();

  // ניסוי להפעיל מוזיקת רקע אוטומטית כשנכנסים למשחק (יתכן שבחלק מהדפדפנים יידרש קליק ראשון)
  if (soundEnabled) {
    if (!audioCtx) initAudio();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    startBackgroundMusic();
  }
});

// Track player join times to prevent speedhack duplicates
let playerJoinTimes = {};
const MIN_PLAYER_JOIN_INTERVAL = 500; // Minimum 500ms between same player join events

socket.on('player:join', (p) => {
  if (!p || !p.id) return;
  
  // Prevent speedhack - rate limit player join events
  const now = Date.now();
  if (playerJoinTimes[p.id] && (now - playerJoinTimes[p.id] < MIN_PLAYER_JOIN_INTERVAL)) {
    // Too soon since last join for this player - ignore to prevent duplicates
    return;
  }
  playerJoinTimes[p.id] = now;
  
  // Prevent duplicate players - check if player already exists
  if (players[p.id]) {
    // Player already exists, just update it (don't create duplicate)
    Object.assign(players[p.id], p);
    const tileX = p.tileX || 0;
    const tileY = p.tileY || 0;
    const { x, y } = tileToScreen(tileX, tileY);
    if (!lastPos[p.id]) lastPos[p.id] = { x, y };
    if (!renderPos[p.id]) renderPos[p.id] = { x, y };
    return;
  }
  
  // Only create new player if it doesn't exist
  players[p.id] = p; 
  const tileX = p.tileX || 0;
  const tileY = p.tileY || 0;
  const { x, y } = tileToScreen(tileX, tileY);
  lastPos[p.id] = { x, y };
  renderPos[p.id] = { x, y };
  lastAngle[p.id] = 0;
  walkPhase[p.id] = 0;
  updateOnlineCount(Object.keys(players).length);
  if (isAdmin) renderAdminPanel();
  // צליל חיבור נחמד כאשר שחקן חדש מצטרף
  if (p.id !== myId) {
    playJoinSound();
  }
});
// Track player update times to prevent speedhack spam
let playerUpdateTimes = {};
const MIN_PLAYER_UPDATE_INTERVAL = 50; // Minimum 50ms between same player update events

socket.on('player:update', (p) => {
  if (!p || !p.id) return;
  
  // Prevent speedhack - rate limit player update events
  const now = Date.now();
  if (playerUpdateTimes[p.id] && (now - playerUpdateTimes[p.id] < MIN_PLAYER_UPDATE_INTERVAL)) {
    // Too soon since last update - ignore to prevent spam
    return;
  }
  playerUpdateTimes[p.id] = now;
  
  // שמור את כל השדות הקיימים (כולל isStarred, isInvisible, coins, score, status, wallPosts) כדי שלא יאבדו
  if (players[p.id]) {
    const existing = players[p.id];
    // עדכן את כל השדות חוץ ממטבעות וניקוד
    const { coins, score, ...rest } = p;
    Object.assign(existing, rest);
    // עדכן מטבעות וניקוד: תמיד קח מהשרת אם הוא שולח ערך
    if (typeof p.coins === 'number') {
      existing.coins = p.coins;
    }
    if (typeof p.score === 'number') {
      existing.score = p.score;
    }
    // עדכן status ו-wallPosts אם קיימים
    if (p.status !== undefined) {
      existing.status = p.status;
    }
    if (Array.isArray(p.wallPosts)) {
      existing.wallPosts = p.wallPosts;
    }
    
    // עדכן את המיקום האיזומטרי אם tileX/tileY השתנו
    if (typeof p.tileX === 'number' || typeof p.tileY === 'number') {
      const tileX = p.tileX !== undefined ? p.tileX : existing.tileX || 0;
      const tileY = p.tileY !== undefined ? p.tileY : existing.tileY || 0;
      // עדכן את tileX ו-tileY
      existing.tileX = tileX;
      existing.tileY = tileY;
      const { x, y } = tileToScreen(tileX, tileY);
      if (!renderPos[p.id]) renderPos[p.id] = { x, y };
      // עדכן את המיקום המחושב (האינטרפולציה תעשה את השאר)
      existing.x = x;
      existing.y = y;
    }
  } else {
    // Player doesn't exist - create it (but check for duplicates first)
    if (players[p.id]) {
      // Already exists - just update (don't create duplicate)
      Object.assign(players[p.id], p);
    } else {
      // New player - create it
      players[p.id] = p;
    }
    
    // וודא שהמטבעות והניקוד תמיד מספרים
    if (players[p.id].coins === undefined || players[p.id].coins === null) {
      players[p.id].coins = 0;
    }
    if (players[p.id].score === undefined || players[p.id].score === null) {
      players[p.id].score = 0;
    }
    
    // אתחל מיקום - תמיכה בקואורדינטות חלקות או tile-based
    let initX, initY;
    if (typeof p.x === 'number' && typeof p.y === 'number') {
      initX = p.x;
      initY = p.y;
    } else {
      const tileX = p.tileX || 0;
      const tileY = p.tileY || 0;
      const screen = tileToScreen(tileX, tileY);
      initX = screen.x;
      initY = screen.y;
    }
    renderPos[p.id] = { x: initX, y: initY };
    lastPos[p.id] = { x: initX, y: initY };
    players[p.id].x = initX;
    players[p.id].y = initY;
  }
  // עדכן את התצוגה אם זה השחקן שלי
  if (p.id === myId) {
    updateScoreDisplay();
  }
  // עדכן את פאנל המנהלים אם הוא פתוח
  if (isAdmin && adminPanel && adminPanel.classList.contains('open')) {
    renderAdminPanel();
  }
});
socket.on('collectible:spawn', (c) => { collectibles[c.id] = c; });
socket.on('collectible:collected', (data) => {
  delete collectibles[data.collectibleId];
  // עדכן את המטבעות והניקוד של השחקן שאוסף
  if (players[data.playerId]) {
    players[data.playerId].score = data.score;
    players[data.playerId].coins = data.coins;
  }
  if (data.playerId === myId) {
    updateScoreDisplay();
    // הצג אפקט מטבעות בלבד (אין יותר ניקוד / מטבעות כחולים)
    const collectibleType = data.collectibleType;
    const typeInfo = collectibleTypes[collectibleType];
    
    if (typeInfo && typeInfo.givesCoins) {
      const oldCoins = (players[myId]?.coins || 0) - (data.value || 0);
      const coinsGained = data.coins - oldCoins;
      if (coinsGained > 0) {
        showCoinsCollectionEffect(coinsGained);
      }
    }
  }
  if (isAdmin) renderAdminPanel();
});
socket.on('leaderboard:update', (lb) => {
  leaderboard = lb;
  updateLeaderboard();
});
socket.on('spinwheel:result', (data) => {
  if (data && data.success && data.prize) {
    updateScoreDisplay();
    // Show notification
    const resultMsg = document.getElementById('spinWheelResult');
    if (resultMsg) {
      const totalText = typeof data.coins === 'number' ? t('spinTotalCoins', { coins: data.coins }) : '';
      resultMsg.textContent = `${t('spinWinMessage', { prize: data.prize })} ${totalText}`.trim();
    }
    // Update spin counter with SERVER time
    if (typeof data.remaining === 'number') {
      updateSpinCounter(
        data.remaining,
        data.used || 0,
        false,
        data.cooldownUntil,
        data.timeRemaining,
        data.serverTime
      );
    }
  } else if (data && !data.success) {
    // Show error message
    const resultMsg = document.getElementById('spinWheelResult');
    if (resultMsg) {
      resultMsg.textContent = data.error || t('spinErrorUnavailable');
    }
    if (typeof data.remaining === 'number') {
      updateSpinCounter(
        data.remaining,
        data.used || 0,
        false,
        data.cooldownUntil,
        data.timeRemaining,
        data.serverTime
      );
    }
  }
});

let countdownInterval = null;
let serverTimeOffset = 0; // Difference between server time and client time
let serverRefreshInterval = null;

function updateSpinCounter(remaining, used, isAdmin, cooldownUntil, timeRemaining, serverTime) {
  const counter = document.getElementById('spinWheelCounter');
  if (!counter) return;
  
  // Clear existing intervals
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
  if (serverRefreshInterval) {
    clearInterval(serverRefreshInterval);
    serverRefreshInterval = null;
  }
  
  // Calculate server time offset (prevents speedhack)
  // Server sends its current time, we calculate the offset to sync client with server
  if (serverTime && typeof serverTime === 'number') {
    serverTimeOffset = serverTime - Date.now();
  }
  
  if (isAdmin || remaining === Infinity) {
    counter.textContent = t('spinAdminLabel');
    counter.style.color = '#FFD700';
    return;
  }
  
  if (remaining > 0) {
    counter.textContent = t('spinCounterStatus', { remaining, used });
    counter.style.color = '#FFD700';
    return;
  }
  
  // In cooldown - start countdown based on SERVER time (prevents speedhack)
  if (cooldownUntil && timeRemaining > 0) {
    // Use server's end time as reference point
    const serverEndTime = new Date(cooldownUntil).getTime();
    let lastServerTime = serverTime || Date.now();
    let lastClientTime = Date.now();
    
    function updateCountdown() {
      // Calculate current SERVER time (client time + offset)
      // This prevents speedhack because we always calculate based on server's time
      const currentClientTime = Date.now();
      const elapsed = currentClientTime - lastClientTime;
      lastClientTime = currentClientTime;
      
      // Update server time estimate
      const currentServerTime = lastServerTime + elapsed;
      
      // Calculate remaining time based on SERVER time
      const remaining = Math.max(0, serverEndTime - currentServerTime);
      
      if (remaining <= 0) {
        // Cooldown finished - refresh status from SERVER (can't be hacked)
        counter.textContent = t('spinCounterLoadingFull');
        counter.style.color = '#FFD700';
        clearInterval(countdownInterval);
        countdownInterval = null;
        if (serverRefreshInterval) {
          clearInterval(serverRefreshInterval);
          serverRefreshInterval = null;
        }
        
        // Request new status from SERVER - this will validate on server side
        socket.emit('spinwheel:getStatus', {}, (status) => {
          if (status) {
            updateSpinCounter(
              status.remaining,
              status.used || 0,
              status.isAdmin,
              status.cooldownUntil,
              status.timeRemaining,
              status.serverTime
            );
          }
        });
        return;
      }
      
      const hours = Math.floor(remaining / (1000 * 60 * 60));
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
      
      const timeText = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      counter.textContent = t('spinCooldownLabel', { time: timeText });
      counter.style.color = '#ff6666';
    }
    
    updateCountdown();
    
    // Update countdown every second
    countdownInterval = setInterval(updateCountdown, 1000);
    
    // Every 5 seconds, refresh from SERVER to prevent speedhack/cheat engine
    serverRefreshInterval = setInterval(() => {
      socket.emit('spinwheel:getStatus', {}, (status) => {
        if (status) {
          // Recalculate offset with fresh server time (prevents speedhack)
          if (status.serverTime) {
            serverTimeOffset = status.serverTime - Date.now();
            lastServerTime = status.serverTime;
            lastClientTime = Date.now();
            
            // If still in cooldown, update with server's calculation
            if (status.cooldownUntil && status.timeRemaining > 0) {
              updateSpinCounter(
                status.remaining,
                status.used || 0,
                status.isAdmin,
                status.cooldownUntil,
                status.timeRemaining,
                status.serverTime
              );
            }
          }
        }
      });
    }, 5000); // Refresh from server every 5 seconds to prevent speedhack
  } else {
    counter.textContent = t('spinCounterStatus', { remaining, used });
    counter.style.color = '#ff6666';
  }
}

socket.on('admin:coinsGranted', (data) => {
  const amount = data && typeof data.amount === 'number' ? data.amount : 0;
  const fromName = (data && data.fromName) || t('genericAdmin');
  if (amount > 0) {
    showAdminGiftNotice(amount, fromName);
    addSystemMessage(t('adminCoinsGranted', { amount, name: fromName }));
  }
});
socket.on('player:leave', (id) => { 
  delete players[id]; 
  delete lastPos[id]; 
  delete renderPos[id];
  delete lastAngle[id]; 
  delete walkPhase[id];
  updateOnlineCount(Object.keys(players).length);
  if (isAdmin) renderAdminPanel();
});

// Coins / leaderboard UI functions
function updateScoreDisplay() {
  if (!scoreDisplay) return;
  const me = players[myId];
  const coins = me ? (me.coins || 0) : 0;
  scoreDisplay.textContent = t('coinsDisplay', { coins });
}

function updateLeaderboard() {
  if (!leaderboardList) return;
  leaderboardList.innerHTML = '';
  if (leaderboard.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'leaderboardEmpty';
    empty.textContent = t('leaderboardEmpty');
    leaderboardList.appendChild(empty);
    return;
  }
  leaderboard.forEach((entry, index) => {
    const row = document.createElement('div');
    row.className = 'leaderboardRow';
    if (entry.id === myId) row.classList.add('isMe');
    const rank = document.createElement('span');
    rank.className = 'rank';
    rank.textContent = `${index + 1}.`;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = entry.name;
    const score = document.createElement('span');
    score.className = 'score';
    score.textContent = `${entry.coins} מטבעות`;
    row.appendChild(rank);
    row.appendChild(name);
    row.appendChild(score);
    leaderboardList.appendChild(row);
  });
}

function showCollectionEffect(points) {
  // Create floating text effect
  const me = players[myId];
  if (!me) return;
  const rp = renderPos[myId] || { x: me.x, y: me.y };
  const effect = {
    text: `+${points}`,
    x: rp.x,
    y: rp.y - 30,
    life: 1.0,
    vy: -30
  };
  collectionEffects.push(effect);
}

function showCoinsAddedEffect(coins) {
  // Create floating text effect for coins added from admin panel
  const me = players[myId];
  if (!me) return;
  const rp = renderPos[myId] || { x: me.x, y: me.y };
  const effect = {
    text: `+${coins} 🪙`,
    x: rp.x,
    y: rp.y - 30,
    life: 1.5,
    vy: -30,
    color: '#FFD700' // Gold color for coins
  };
  collectionEffects.push(effect);
}

function showCoinsCollectionEffect(coins) {
  // Create floating text effect for coins collected from map
  const me = players[myId];
  if (!me) return;
  const rp = renderPos[myId] || { x: me.x, y: me.y };
  const effect = {
    text: `+${coins} 🪙`,
    x: rp.x,
    y: rp.y - 30,
    life: 1.0,
    vy: -30,
    color: '#FFD700' // Gold color for coins
  };
  collectionEffects.push(effect);
}

const collectionEffects = []; // { text, x, y, life, vy }

// חלונית קופצת כאשר מנהל מוסיף לי מטבעות
let adminGiftOverlay = null;
function showAdminGiftNotice(amount, fromName) {
  if (adminGiftOverlay) {
    adminGiftOverlay.remove();
    adminGiftOverlay = null;
  }
  adminGiftOverlay = document.createElement('div');
  adminGiftOverlay.className = 'adminGiftOverlay';
  const win = document.createElement('div');
  win.className = 'adminGiftWindow';

  const header = document.createElement('div');
  header.className = 'adminGiftHeader';
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = t('adminGiftTitle');
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'closeBtn';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => {
    adminGiftOverlay.remove();
    adminGiftOverlay = null;
  });
  header.appendChild(title);
  header.appendChild(closeBtn);

  const body = document.createElement('div');
  body.className = 'adminGiftBody';
  const msg = document.createElement('p');
  msg.textContent = t('adminGiftMessage', { amount });
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = t('adminGiftHint', { name: fromName || t('genericAdmin') });
  body.appendChild(msg);
  body.appendChild(hint);

  win.appendChild(header);
  win.appendChild(body);
  adminGiftOverlay.appendChild(win);
  document.body.appendChild(adminGiftOverlay);

  adminGiftOverlay.addEventListener('click', (e) => {
    if (e.target === adminGiftOverlay) {
      adminGiftOverlay.remove();
      adminGiftOverlay = null;
    }
  });
}

// ציור מיני-מפה בצד ימין
function drawMinimap() {
  if (!minimap || !minimapCtx) return;
  const mw = minimap.width;
  const mh = minimap.height;
  minimapCtx.clearRect(0, 0, mw, mh);

  // רקע
  minimapCtx.fillStyle = '#E8E8E8';
  minimapCtx.fillRect(0, 0, mw, mh);

  const tileSize = Math.min(mw / ROOM_WIDTH, mh / ROOM_HEIGHT) * 0.8;
  const offX = (mw - ROOM_WIDTH * tileSize) / 2;
  const offY = (mh - ROOM_HEIGHT * tileSize) / 2;

  // Draw room tiles
  minimapCtx.fillStyle = '#F5F5DC';
  for (let ty = 0; ty < ROOM_HEIGHT; ty++) {
    for (let tx = 0; tx < ROOM_WIDTH; tx++) {
      const x = offX + tx * tileSize;
      const y = offY + ty * tileSize;
      minimapCtx.fillRect(x, y, tileSize, tileSize);
      minimapCtx.strokeStyle = '#DDD';
      minimapCtx.strokeRect(x, y, tileSize, tileSize);
    }
  }

  // שחקנים
  for (const id in players) {
    const p = players[id];
    if (p.isInvisible && id !== myId) continue;
    const x = offX + (p.tileX || 0) * tileSize + tileSize / 2;
    const y = offY + (p.tileY || 0) * tileSize + tileSize / 2;
    minimapCtx.beginPath();
    if (id === myId) {
      minimapCtx.fillStyle = '#00e0ff';
      minimapCtx.arc(x, y, 3, 0, Math.PI * 2);
    } else {
      minimapCtx.fillStyle = '#333';
      minimapCtx.arc(x, y, 2, 0, Math.PI * 2);
    }
    minimapCtx.fill();
  }
}

// קליק על המיני-מפה – התשגרות למיקום שנבחר
if (minimap) {
  minimap.addEventListener('click', (e) => {
    const rect = minimap.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const mw = minimap.width;
    const mh = minimap.height;
    const tileSize = Math.min(mw / ROOM_WIDTH, mh / ROOM_HEIGHT) * 0.8;
    const offX = (mw - ROOM_WIDTH * tileSize) / 2;
    const offY = (mh - ROOM_HEIGHT * tileSize) / 2;

    const tileX = Math.floor((mx - offX) / tileSize);
    const tileY = Math.floor((my - offY) / tileSize);
    
    if (tileX >= 0 && tileX < ROOM_WIDTH && tileY >= 0 && tileY < ROOM_HEIGHT) {
      socket.emit('player:moveToTile', { tileX, tileY });
    }
  });
}

// כפתור מפה: שלושה מצבים – קטנה, גדולה, מוסתרת לגמרי
if (minimapToggleBtn && minimapContainer) {
  function applyMinimapState() {
    minimapContainer.classList.remove('expanded');
    if (minimapState === 'large') {
      minimapContainer.classList.add('expanded');
    }
    updateMinimapSize();

    if (minimapState === 'hidden') {
      minimapToggleBtn.textContent = t('minimapOpen');
    } else if (minimapState === 'normal') {
      minimapToggleBtn.textContent = t('minimapSmall');
    } else {
      minimapToggleBtn.textContent = t('minimapLarge');
    }
  }

  minimapToggleBtn.addEventListener('click', () => {
    // מעבר בין המצבים: קטנה → גדולה → מוסתרת → קטנה → ...
    if (minimapState === 'normal') {
      minimapState = 'large';
    } else if (minimapState === 'large') {
      minimapState = 'hidden';
    } else {
      minimapState = 'normal';
    }
    applyMinimapState();
  });

  // הגדר מצב התחלתי
  applyMinimapState();
}

// כפתור סאונד – הפעלת / כיבוי צלילים
if (soundToggleBtn) {
  soundToggleBtn.addEventListener('click', async () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) {
      if (!audioCtx) initAudio();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      soundToggleBtn.textContent = '🔊';
      startBackgroundMusic();
    } else {
      soundToggleBtn.textContent = '🔇';
      stopBackgroundMusic();
    }
  });
}

// Leaderboard panel controls
if (leaderboardBtn) {
  leaderboardBtn.addEventListener('click', () => {
    leaderboardPanel.classList.add('open');
    leaderboardPanel.setAttribute('aria-hidden', 'false');
    socket.emit('leaderboard:request');
  });
}
if (closeLeaderboard) {
  closeLeaderboard.addEventListener('click', () => {
    leaderboardPanel.classList.remove('open');
    leaderboardPanel.setAttribute('aria-hidden', 'true');
  });
}
document.addEventListener('click', (e) => {
  if (leaderboardPanel && !leaderboardPanel.contains(e.target) && e.target !== leaderboardBtn) {
    leaderboardPanel.classList.remove('open');
    leaderboardPanel.setAttribute('aria-hidden', 'true');
  }
});

// Simple admin dashboard (local only, with basic "secret" prompt)
function renderAdminPanel() {
  if (!adminPanel || !adminStats || !adminPlayers) return;

  const me = players[myId];
  const playerCount = Object.keys(players).length;
  const collectibleCount = Object.keys(collectibles).length;
  const speed = world && typeof world.speed === 'number' ? world.speed : '—';

  adminStats.innerHTML = `
    <div><strong>${t('adminConnectedPlayers')}:</strong> ${playerCount}</div>
    <div><strong>${t('adminCollectiblesLabel')}:</strong> ${collectibleCount}</div>
    <div><strong>${t('adminRoomSizeLabel')}:</strong> ${ROOM_WIDTH} × ${ROOM_HEIGHT}</div>
    ${me ? `<div class="meLine"><strong>${t('adminMeLabel')}:</strong> ${me.name || me.username || t('genericPlayer')} (${t('coinsDisplay', { coins: me.coins || 0 })})</div>` : ''}
  `;

  // כפתורי קיצור להוספת מטבעות לעצמי ישירות מהכותרת
  if (me) {
    const selfControls = document.createElement('div');
    selfControls.style.marginTop = '6px';
    selfControls.style.display = 'flex';
    selfControls.style.gap = '6px';

    const add50 = document.createElement('button');
    add50.type = 'button';
    add50.textContent = t('adminAdd50Label');
    add50.className = 'adminSelfCoinsBtn';
    add50.addEventListener('click', () => {
      // עדכון מקומי מהיר
      const mePlayer = players[myId];
      if (!mePlayer) return;
      mePlayer.coins = (mePlayer.coins || 0) + 50;
      updateScoreDisplay();
      showCoinsAddedEffect(50);
      renderAdminPanel();
      socket.emit('admin:addCoins', { targetId: myId, amount: 50 });
    });

    const add500 = document.createElement('button');
    add500.type = 'button';
    add500.textContent = t('adminAdd500Label');
    add500.className = 'adminSelfCoinsBtn';
    add500.addEventListener('click', () => {
      const mePlayer = players[myId];
      if (!mePlayer) return;
      mePlayer.coins = (mePlayer.coins || 0) + 500;
      updateScoreDisplay();
      showCoinsAddedEffect(500);
      renderAdminPanel();
      socket.emit('admin:addCoins', { targetId: myId, amount: 500 });
    });

    selfControls.appendChild(add50);
    selfControls.appendChild(add500);
    adminStats.appendChild(selfControls);
  }

  adminPlayers.innerHTML = '';
  if (playerCount === 0) {
    const empty = document.createElement('div');
    empty.textContent = t('adminNoPlayers');
    empty.style.color = '#888';
    adminPlayers.appendChild(empty);
    return;
  }

  Object.values(players).forEach(p => {
    const row = document.createElement('div');
    row.className = 'adminPlayerRow' + (p.id === myId ? ' me' : '');

    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = p.name || p.username || t('genericPlayer');

    const id = document.createElement('div');
    id.className = 'id';
    id.textContent = p.id;

    const score = document.createElement('div');
    score.className = 'score';
    score.textContent = `${p.coins || 0} 🪙`;

    const controls = document.createElement('div');
    controls.className = 'controls';

    // כפתור כוכב מנהל – רלוונטי רק לעצמי (אבל כולם רואים את הכוכב במשחק)
    if (p.id === myId) {
      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      const starred = !!p.isStarred;
      starBtn.textContent = starred ? '⭐' : '☆';
      starBtn.title = t('adminStarTooltip');
      if (starred) starBtn.classList.add('is-on');
      starBtn.addEventListener('click', () => {
        const player = players[p.id];
        if (!player) return;
        const next = !player.isStarred;
        player.isStarred = next;        // עדכון מקומי כדי שהכפתור והכוכב יגיבו מיד
        renderAdminPanel();
        socket.emit('admin:setFlags', { targetId: p.id, isStarred: next });
      });
      controls.appendChild(starBtn);

      // כפתור Ghost Mode - רק למנהלים, רק לעצמם
      const ghostBtn = document.createElement('button');
      ghostBtn.type = 'button';
      const isGhost = !!p.isGhost;
      ghostBtn.textContent = isGhost ? '👻' : '👤';
      ghostBtn.title = isGhost ? t('adminGhostOnTooltip') : t('adminGhostOffTooltip');
      if (isGhost) ghostBtn.classList.add('is-on');
      ghostBtn.style.background = isGhost ? '#ff6666' : '#4a4a4a';
      ghostBtn.addEventListener('click', () => {
        const player = players[p.id];
        if (!player) return;
        const nextGhost = !player.isGhost;
        player.isGhost = nextGhost;
        if (nextGhost) {
          player.isInvisible = true;
        }
        renderAdminPanel();
        socket.emit('admin:toggleGhost');
      });
      controls.appendChild(ghostBtn);
    }

    const invisBtn = document.createElement('button');
    invisBtn.type = 'button';
    invisBtn.textContent = p.isInvisible ? '👻' : '👁️';
    invisBtn.title = t('adminInvisibleTooltip');
    if (p.isInvisible) invisBtn.classList.add('is-on');
    invisBtn.addEventListener('click', () => {
      const player = players[p.id];
      if (!player) return;
      const nextInv = !player.isInvisible;
      player.isInvisible = nextInv;     // עדכון מקומי מיידי
      renderAdminPanel();
      socket.emit('admin:setFlags', { targetId: p.id, isInvisible: nextInv });
    });

    controls.appendChild(invisBtn);

    // כפתור מיוט - רק למנהלים
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    const now = Date.now();
    const isMuted = !!(p.isMuted && p.mutedUntil && now < p.mutedUntil);
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
    if (isMuted) {
      const timeLeftMs = p.mutedUntil - now;
      const minutesLeft = Math.floor(timeLeftMs / 60000);
      const secondsLeft = Math.floor((timeLeftMs % 60000) / 1000);
      const timeText = `${String(minutesLeft).padStart(2, '0')}:${String(secondsLeft).padStart(2, '0')}`;
      muteBtn.title = t('adminMuteRemaining', { time: timeText });
      muteBtn.classList.add('is-on');
    } else {
      muteBtn.title = t('adminMuteTooltip');
    }
    muteBtn.addEventListener('click', () => {
      const player = players[p.id];
      if (!player) return;
      const nextMuted = !isMuted;
      player.isMuted = nextMuted;
      if (nextMuted) {
        player.mutedUntil = Date.now() + (10 * 60 * 1000); // 10 minutes
      } else {
        player.mutedUntil = null;
      }
      renderAdminPanel();
      socket.emit('admin:setFlags', { targetId: p.id, isMuted: nextMuted });
    });
    controls.appendChild(muteBtn);

    // כפתור להוספת מטבעות - עם תפריט נפתח
    const addCoinsContainer = document.createElement('div');
    addCoinsContainer.className = 'adminAddCoinsContainer';
    
    const addCoinsBtn = document.createElement('button');
    addCoinsBtn.type = 'button';
    addCoinsBtn.textContent = '🪙+';
    addCoinsBtn.title = t('adminAddCoinsTooltip');
    addCoinsBtn.className = 'adminAddCoinsBtn';
    
    const addCoinsMenu = document.createElement('div');
    addCoinsMenu.className = 'adminAddCoinsMenu';
    addCoinsMenu.style.display = 'none';
    
    // כפתורים מהירים
    const quickAmounts = [10, 50, 100, 500];
    quickAmounts.forEach(amt => {
      const quickBtn = document.createElement('button');
      quickBtn.type = 'button';
      quickBtn.textContent = `+${amt}`;
      quickBtn.className = 'adminAddCoinsQuickBtn';
      quickBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        addCoinsToPlayer(p.id, amt);
        addCoinsMenu.style.display = 'none';
      });
      addCoinsMenu.appendChild(quickBtn);
    });
    
    // כפתור להזנה ידנית
    const customBtn = document.createElement('button');
    customBtn.type = 'button';
    customBtn.textContent = t('adminCustomAmount');
    customBtn.className = 'adminAddCoinsCustomBtn';
    customBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      addCoinsMenu.style.display = 'none';
      const amount = prompt(t('adminPromptAddCoins', { name: p.name || p.username || t('genericPlayer') }), '10');
      if (amount === null) return;
      const num = parseInt(amount, 10);
      if (isNaN(num) || num <= 0) {
        alert(t('adminInvalidAmount'));
        return;
      }
      addCoinsToPlayer(p.id, num);
    });
    addCoinsMenu.appendChild(customBtn);
    
    addCoinsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = addCoinsMenu.style.display !== 'none';
      addCoinsMenu.style.display = isVisible ? 'none' : 'block';
    });
    
    // סגור תפריט כשלוחצים מחוץ לו
    document.addEventListener('click', (e) => {
      if (!addCoinsContainer.contains(e.target)) {
        addCoinsMenu.style.display = 'none';
      }
    });
    
    addCoinsContainer.appendChild(addCoinsBtn);
    addCoinsContainer.appendChild(addCoinsMenu);
    controls.appendChild(addCoinsContainer);
    
    // פונקציה להוספת מטבעות עם אנימציה
    function addCoinsToPlayer(playerId, amount) {
      const player = players[playerId];
      if (!player) return;
      
      // עדכון מקומי מיידי (optimistic update)
      const oldCoins = player.coins || 0;
      player.coins = oldCoins + amount;
      
      // עדכן תצוגה
      if (player.id === myId) {
        updateScoreDisplay();
        // אנימציה ויזואלית
        showCoinsAddedEffect(amount);
      }
      
      // עדכן את הפאנל מיד
      renderAdminPanel();
      
      // שלח לשרת
      socket.emit('admin:addCoins', { targetId: playerId, amount: amount });
    }
    row.appendChild(name);
    row.appendChild(id);
    row.appendChild(score);
    row.appendChild(controls);
    adminPlayers.appendChild(row);
  });

  // ---- רשימת כל המשתמשים הרשומים (אונליין / אופליין) ----
  if (adminUsers) {
    adminUsers.innerHTML = '';
    if (!adminUsersSnapshot || adminUsersSnapshot.length === 0) {
      const loading = document.createElement('div');
      loading.textContent = t('adminUsersLoading');
      loading.style.color = '#888';
      adminUsers.appendChild(loading);
    } else {
      adminUsersSnapshot.forEach(u => {
        const row = document.createElement('div');
        row.className = 'adminUserRow';

        const name = document.createElement('div');
        name.className = 'name';
        name.textContent = u.username;

        const status = document.createElement('div');
        status.className = 'status';
        status.textContent = u.online ? t('playerOnlineLabel') : t('playerOfflineLabel');
        status.style.color = u.online ? '#4caf50' : '#888';

        const coins = document.createElement('div');
        coins.className = 'coins';
        coins.textContent = `${u.coins || 0} 🪙`;

        row.appendChild(name);
        row.appendChild(status);
        row.appendChild(coins);
        adminUsers.appendChild(row);
      });
    }
  }
}

// עדכון אוטומטי של פאנל המנהל כל 5 שניות כדי להציג זמן מיוט
let adminPanelUpdateInterval = null;

if (adminBtn && adminPanel) {
  // כפתור פאנל מנהלים זמין רק למשתמשים שהשרת סימן כמנהלים (למשל lior / liorman)
  adminBtn.addEventListener('click', () => {
    if (!isAdmin) {
      alert(t('adminAccessOnly'));
        return;
      }
    // בקש מהשרת תמונת מצב עדכנית של כל המשתמשים הרשומים
    socket.emit('admin:requestUsers');
    renderAdminPanel();
    adminPanel.classList.add('open');
    adminPanel.setAttribute('aria-hidden', 'false');
    
    // התחל עדכון אוטומטי כל 5 שניות
    if (adminPanelUpdateInterval) {
      clearInterval(adminPanelUpdateInterval);
    }
    adminPanelUpdateInterval = setInterval(() => {
      if (adminPanel && adminPanel.classList.contains('open') && isAdmin) {
        renderAdminPanel();
      } else {
        // אם הפאנל סגור, עצור את העדכון האוטומטי
        if (adminPanelUpdateInterval) {
          clearInterval(adminPanelUpdateInterval);
          adminPanelUpdateInterval = null;
        }
      }
    }, 5000); // עדכון כל 5 שניות
  });
}

// קבלת תמונת מצב של כל המשתמשים הרשומים מהשרת
socket.on('admin:usersSnapshot', (payload) => {
  if (!payload || !Array.isArray(payload.users)) return;
  adminUsersSnapshot = payload.users;
  if (isAdmin && adminPanel && adminPanel.classList.contains('open')) {
    renderAdminPanel();
  }
});

if (closeAdmin && adminPanel) {
  closeAdmin.addEventListener('click', () => {
    adminPanel.classList.remove('open');
    adminPanel.setAttribute('aria-hidden', 'true');
    // עצור עדכון אוטומטי כשסוגרים את הפאנל
    if (adminPanelUpdateInterval) {
      clearInterval(adminPanelUpdateInterval);
      adminPanelUpdateInterval = null;
    }
  });
}

document.addEventListener('click', (e) => {
  if (
    adminPanel &&
    adminPanel.classList.contains('open') &&
    !adminPanel.contains(e.target) &&
    e.target !== adminBtn
  ) {
    adminPanel.classList.remove('open');
    adminPanel.setAttribute('aria-hidden', 'true');
    // עצור עדכון אוטומטי כשסוגרים את הפאנל
    if (adminPanelUpdateInterval) {
      clearInterval(adminPanelUpdateInterval);
      adminPanelUpdateInterval = null;
    }
  }
});

// Drawing helpers for a simple humanoid sprite
function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w)/2, Math.abs(h)/2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Isometric 2.5D character spritesheet system (Woozworld-style)
// Directions: 0=Down, 1=Left, 2=Up, 3=Right (isometric view)
const SPRITE_WIDTH = 32;
const SPRITE_HEIGHT = 48;
const SPRITE_FRAMES = 4; // frames per direction

// Generate simple placeholder spritesheet
function createCharacterSpritesheet(color, clothes) {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_WIDTH * SPRITE_FRAMES;
  canvas.height = SPRITE_HEIGHT * 4; // 4 directions
  const ctx = canvas.getContext('2d');
  
  // Draw placeholder sprites for each direction and frame
  for (let dir = 0; dir < 4; dir++) {
    for (let frame = 0; frame < SPRITE_FRAMES; frame++) {
      const x = frame * SPRITE_WIDTH;
      const y = dir * SPRITE_HEIGHT;
      
      ctx.save();
      ctx.translate(x + SPRITE_WIDTH / 2, y + SPRITE_HEIGHT); // Anchor at feet
      
      // Body (base layer) - draws head, body, arms, legs (but not face details yet)
      drawSpriteBodyBase(ctx, dir, frame, color);
      
      // Clothes layers (before hair so hair appears on top)
      if (clothes) {
        if (clothes.shirt) drawSpriteShirt(ctx, dir, frame, clothes.shirt);
        if (clothes.pants) drawSpritePants(ctx, dir, frame, clothes.pants);
      }
      
      // Hair (drawn before face details in profile view, so face details appear on top)
      if (clothes && clothes.hair) {
        drawSpriteHair(ctx, dir, frame, clothes.hair);
      }
      
      // Face details (eyes, nose, mouth) - drawn after hair so they're always visible
      drawSpriteFaceDetails(ctx, dir, frame);
      
      // Hat (drawn last, on top of everything)
      if (clothes && clothes.hat) {
        drawSpriteHat(ctx, dir, frame, clothes.hat);
      }
      
      ctx.restore();
    }
  }
  
  return canvas;
}

// Draw body base layer (head and body, without face details)
function drawSpriteBodyBase(ctx, dir, frame, color) {
  const walkOffset = Math.sin(frame * Math.PI * 0.5) * 2;
  
  // Body (torso)
  ctx.fillStyle = color;
  ctx.fillRect(-8, -30, 16, 20);
  
  // Head
  ctx.fillStyle = '#FFDBAC'; // Skin color
  ctx.beginPath();
  ctx.arc(0, -35 + walkOffset, 8, 0, Math.PI * 2);
  ctx.fill();
  
  // Arms (swinging based on frame)
  const armSwing = Math.sin(frame * Math.PI * 0.5) * 3;
  ctx.fillStyle = color;
  ctx.fillRect(-12, -25, 4, 12 + armSwing);
  ctx.fillRect(8, -25, 4, 12 - armSwing);
  
  // Legs (walking animation)
  const legOffset = Math.sin(frame * Math.PI * 0.5) * 3;
  ctx.fillStyle = color;
  ctx.fillRect(-6, -10, 4, 10 + legOffset);
  ctx.fillRect(2, -10, 4, 10 - legOffset);
}

// Draw face details (eyes, nose, mouth) - drawn after hair so they're always visible
function drawSpriteFaceDetails(ctx, dir, frame) {
  const walkOffset = Math.sin(frame * Math.PI * 0.5) * 2;
  
  // Eyes - white part (profile view for Left/Right directions)
  ctx.fillStyle = '#ffffff';
  if (dir === 0 || dir === 2) { // Down or Up - both eyes visible (front view)
    ctx.beginPath();
    ctx.arc(-3, -38 + walkOffset, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, -38 + walkOffset, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (dir === 1) { // Left - profile view, only left eye visible
    ctx.beginPath();
    ctx.arc(-3, -38 + walkOffset, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Draw profile nose line
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-3, -38 + walkOffset);
    ctx.lineTo(-5, -35 + walkOffset);
    ctx.stroke();
  } else { // Right - profile view, only right eye visible
    ctx.beginPath();
    ctx.arc(3, -38 + walkOffset, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Draw profile nose line
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(3, -38 + walkOffset);
    ctx.lineTo(5, -35 + walkOffset);
    ctx.stroke();
  }
  
  // Pupils (אישונים) - profile view for Left/Right
  ctx.fillStyle = '#111111';
  if (dir === 0 || dir === 2) { // Down or Up - both pupils (front view)
    ctx.beginPath();
    ctx.arc(-3, -37.5 + walkOffset, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, -37.5 + walkOffset, 0.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (dir === 1) { // Left - profile view, only left pupil
    ctx.beginPath();
    ctx.arc(-3, -37.5 + walkOffset, 0.7, 0, Math.PI * 2);
    ctx.fill();
  } else { // Right - profile view, only right pupil
    ctx.beginPath();
    ctx.arc(3, -37.5 + walkOffset, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Nose (אף) - profile view for Left/Right
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 0.6;
  ctx.lineCap = 'round';
  if (dir === 0 || dir === 2) { // Down or Up - front view, center nose
    ctx.beginPath();
    ctx.moveTo(0, -36 + walkOffset);
    ctx.lineTo(0, -35 + walkOffset);
    ctx.stroke();
  } else if (dir === 1) { // Left - profile view, nose on left side
    ctx.beginPath();
    ctx.moveTo(-3, -36 + walkOffset);
    ctx.lineTo(-5, -35 + walkOffset);
    ctx.stroke();
  } else { // Right - profile view, nose on right side
    ctx.beginPath();
    ctx.moveTo(3, -36 + walkOffset);
    ctx.lineTo(5, -35 + walkOffset);
    ctx.stroke();
  }
  
  // Mouth (פה) - profile view for Left/Right
  const mouthY = -33.5 + walkOffset;
  const mouthW = 4.4;
  const mouthH = 2.4;
  if (dir === 0 || dir === 2) { // Down or Up - front view, center mouth
    // Mouth outline
    ctx.fillStyle = '#5b2b2b';
    ctx.beginPath();
    ctx.ellipse(0, mouthY, mouthW/2, mouthH/2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Teeth (upper)
    ctx.fillStyle = '#f8f8f8';
    ctx.beginPath();
    ctx.rect(-mouthW/2 + 0.2, mouthY - mouthH/2 + 0.1, mouthW - 0.4, mouthH/2);
    ctx.fill();
    // Tongue (lower)
    ctx.fillStyle = '#d55454';
    ctx.beginPath();
    ctx.arc(0, mouthY + mouthH/4, mouthW/3, 0, Math.PI, false);
    ctx.fill();
  } else if (dir === 1) { // Left - profile view, mouth on left side
    ctx.fillStyle = '#5b2b2b';
    ctx.beginPath();
    ctx.ellipse(-2, mouthY, mouthW/3, mouthH/2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else { // Right - profile view, mouth on right side
    ctx.fillStyle = '#5b2b2b';
    ctx.beginPath();
    ctx.ellipse(2, mouthY, mouthW/3, mouthH/2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Arms (swinging based on frame)
  const armSwing = Math.sin(frame * Math.PI * 0.5) * 3;
  ctx.fillStyle = color;
  ctx.fillRect(-12, -25, 4, 12 + armSwing);
  ctx.fillRect(8, -25, 4, 12 - armSwing);
  
  // Legs (walking animation)
  const legOffset = Math.sin(frame * Math.PI * 0.5) * 3;
  ctx.fillStyle = color;
  ctx.fillRect(-6, -10, 4, 10 + legOffset);
  ctx.fillRect(2, -10, 4, 10 - legOffset);
}

// Draw hair layer (rotates with direction, shows profile for Left/Right)
function drawSpriteHair(ctx, dir, frame, hairType) {
  const walkOffset = Math.sin(frame * Math.PI * 0.5) * 2;
  
  let hairColor = '#654321'; // Brown hair (default)
  let hairDarkColor = '#4a2f1a';
  if (hairType === 'BlondeHair') {
    hairColor = '#FFD700';
    hairDarkColor = '#DAA520';
  } else if (hairType === 'RedHair') {
    hairColor = '#A52A2A';
    hairDarkColor = '#8B1A1A';
  }
  
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = hairDarkColor;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  
  if (dir === 0 || dir === 2) { // Down or Up - front view
    // Hair top (crown) - above head, not covering face
    ctx.beginPath();
    ctx.arc(0, -42 + walkOffset, 7, Math.PI * 0.75, Math.PI * 0.25, false);
    ctx.fill();
    
    // Hair sides (behind head, not in front)
    ctx.beginPath();
    ctx.arc(-6, -38 + walkOffset, 5, Math.PI * 0.5, Math.PI * 1.5, false);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6, -38 + walkOffset, 5, Math.PI * 1.5, Math.PI * 0.5, false);
    ctx.fill();
    
    // Hair back (behind head)
    ctx.beginPath();
    ctx.arc(0, -35 + walkOffset, 8, Math.PI * 0.3, Math.PI * 0.7, true);
    ctx.fill();
    
    // Hair details (strands)
    ctx.beginPath();
    ctx.moveTo(-2, -42 + walkOffset);
    ctx.lineTo(-1, -40 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -43 + walkOffset);
    ctx.lineTo(0, -41 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -42 + walkOffset);
    ctx.lineTo(1, -40 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -38 + walkOffset);
    ctx.lineTo(-5, -36 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -38 + walkOffset);
    ctx.lineTo(5, -36 + walkOffset);
    ctx.stroke();
  } else if (dir === 1) { // Left - profile view, hair on BACK (not covering face)
    // In profile left: face is on right side, hair should be on left/back (behind head)
    // Hair behind head (not covering face - face is visible on right)
    ctx.beginPath();
    ctx.arc(-6, -38 + walkOffset, 6, Math.PI * 0.3, Math.PI * 1.2, false);
    ctx.fill();
    
    // Hair top (behind, not covering)
    ctx.beginPath();
    ctx.arc(-3, -42 + walkOffset, 5, Math.PI * 0.5, Math.PI * 1.5, false);
    ctx.fill();
    
    // Hair back (behind head)
    ctx.beginPath();
    ctx.arc(-4, -35 + walkOffset, 7, Math.PI * 0.2, Math.PI * 0.8, true);
    ctx.fill();
    
    // Hair strands (behind head only, not covering face)
    ctx.beginPath();
    ctx.moveTo(-6, -40 + walkOffset);
    ctx.lineTo(-5, -38 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -42 + walkOffset);
    ctx.lineTo(-3, -40 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -36 + walkOffset);
    ctx.lineTo(-7, -34 + walkOffset);
    ctx.stroke();
    
    // Small hair strands on top-back (not covering face)
    ctx.beginPath();
    ctx.moveTo(-2, -43 + walkOffset);
    ctx.lineTo(-1, -41 + walkOffset);
    ctx.stroke();
  } else { // Right - profile view, hair on BACK (not covering face)
    // In profile right: face is on left side, hair should be on right/back (behind head)
    // Hair behind head (not covering face - face is visible on left)
    ctx.beginPath();
    ctx.arc(6, -38 + walkOffset, 6, Math.PI * 0.8, Math.PI * 1.7, false);
    ctx.fill();
    
    // Hair top (behind, not covering)
    ctx.beginPath();
    ctx.arc(3, -42 + walkOffset, 5, Math.PI * 1.5, Math.PI * 0.5, false);
    ctx.fill();
    
    // Hair back (behind head)
    ctx.beginPath();
    ctx.arc(4, -35 + walkOffset, 7, Math.PI * 1.2, Math.PI * 1.8, true);
    ctx.fill();
    
    // Hair strands (behind head only, not covering face)
    ctx.beginPath();
    ctx.moveTo(6, -40 + walkOffset);
    ctx.lineTo(5, -38 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -42 + walkOffset);
    ctx.lineTo(3, -40 + walkOffset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -36 + walkOffset);
    ctx.lineTo(7, -34 + walkOffset);
    ctx.stroke();
    
    // Small hair strands on top-back (not covering face)
    ctx.beginPath();
    ctx.moveTo(2, -43 + walkOffset);
    ctx.lineTo(1, -41 + walkOffset);
    ctx.stroke();
  }
}

// Draw shirt layer
function drawSpriteShirt(ctx, dir, frame, shirtType) {
  let shirtColor = '#4A90E2';
  if (shirtType === 'ShadowShirt') shirtColor = '#222';
  else if (shirtType === 'SkyShirt') shirtColor = '#4fa3ff';
  else if (shirtType === 'StarterShirt') shirtColor = '#666';
  
  ctx.fillStyle = shirtColor;
  ctx.fillRect(-8, -28, 16, 18);
}

// Draw pants layer
function drawSpritePants(ctx, dir, frame, pantsType) {
  let pantsColor = '#2C3E50';
  if (pantsType === 'ShadowPants') pantsColor = '#222';
  else if (pantsType === 'SkyPants') pantsColor = '#4fa3ff';
  else if (pantsType === 'StarterPants') pantsColor = '#555';
  
  const legOffset = Math.sin(frame * Math.PI * 0.5) * 3;
  ctx.fillStyle = pantsColor;
  ctx.fillRect(-6, -10, 4, 10 + legOffset);
  ctx.fillRect(2, -10, 4, 10 - legOffset);
}

// Draw hat layer
function drawSpriteHat(ctx, dir, frame, hatType) {
  const walkOffset = Math.sin(frame * Math.PI * 0.5) * 2;
  
  if (hatType === 'SpiderManMask') {
    // Spider-Man mask
    ctx.fillStyle = '#c41e3a';
    ctx.beginPath();
    ctx.arc(0, -38 + walkOffset, 7, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(-4, -40 + walkOffset, 3, 2);
    ctx.fillRect(1, -40 + walkOffset, 3, 2);
  }
}

// Character sprite cache
const spriteCache = new Map();

function getCharacterSprite(color, clothes) {
  const key = `${color}_${JSON.stringify(clothes)}`;
  if (!spriteCache.has(key)) {
    spriteCache.set(key, createCharacterSpritesheet(color, clothes || {}));
  }
  return spriteCache.get(key);
}

// Calculate direction from movement (for isometric view)
// In isometric: 0=Down (south), 1=Left (west), 2=Up (north), 3=Right (east)
function getDirectionFromMovement(vx, vy) {
  // If not moving, default to down
  if (Math.abs(vx) < 0.1 && Math.abs(vy) < 0.1) {
    return 0; // Down
  }
  
  // In isometric view, movement in screen space:
  // Moving right in screen = east = direction 3
  // Moving left in screen = west = direction 1
  // Moving down in screen = south = direction 0
  // Moving up in screen = north = direction 2
  
  // Calculate angle from movement vector
  const angle = Math.atan2(vy, vx);
  
  // Convert angle to isometric direction
  // Isometric view rotated 45 degrees, so we adjust
  if (angle >= -Math.PI/4 && angle < Math.PI/4) {
    return 3; // Right (east)
  } else if (angle >= Math.PI/4 && angle < 3*Math.PI/4) {
    return 2; // Up (north)
  } else if (angle >= 3*Math.PI/4 || angle < -3*Math.PI/4) {
    return 1; // Left (west)
  } else {
    return 0; // Down (south)
  }
}

// Draw humanoid character - simple version (old style)
function drawHumanoid(x, y, isMe, color, phase, amp, scale = 1, clothes = {}, direction = 0) {
  // Use the old simple drawing function
  drawHumanoidOld(x, y, isMe, color, phase, amp, scale, clothes);
}

// OLD drawHumanoid function - keeping for reference but will be replaced
function drawHumanoidOld(x, y, isMe, color, phase, amp, scale = 1, clothes = {}, targetCtx = null) {
  const drawCtx = targetCtx || ctx; // Use provided context or default to global ctx
  const s = scale;
  // Shadow
  drawCtx.save();
  drawCtx.fillStyle = 'rgba(0,0,0,0.45)';
  drawCtx.beginPath();
  drawCtx.ellipse(x, y + 14*s, 14*s, 6*s, 0, 0, Math.PI * 2);
  drawCtx.fill();
  drawCtx.restore();

  // Cape (Behind everything)
  if (clothes && clothes.cape === 'MagicCape') {
    drawCtx.save();
    drawCtx.translate(x, y + Math.sin(phase*2)*2*s);
    drawCtx.fillStyle = '#9370db'; // Purple
    drawCtx.beginPath();
    drawCtx.moveTo(-6*s, -8*s);
    drawCtx.lineTo(6*s, -8*s);
    drawCtx.lineTo(8*s + Math.sin(phase)*4*s, 16*s);
    drawCtx.lineTo(-8*s + Math.sin(phase)*4*s, 16*s);
    drawCtx.fill();
    drawCtx.restore();
  }
  
  // Bobbing while walking
  const bob = Math.sin(phase * 2) * 1.5 * amp * s;

  drawCtx.save();
  drawCtx.translate(x, y + bob);

  // Torso – גוף בסיס + שכבת חולצה "על" הגוף
  let baseTorsoColor = '#caa37a'; // צבע גוף ברירת מחדל מתחת לבגדים
  drawCtx.fillStyle = baseTorsoColor;
  drawCtx.strokeStyle = '#222';        // בלי מסגרת לבנה מיוחדת לשחקן שלי
  drawCtx.lineWidth = 2 * s;

  // צורת גוף אנושית: כתפיים, מותניים, אגן
  drawCtx.beginPath();
  // כתף שמאל
  drawCtx.moveTo(-6*s, -8*s);
  // כתף ימין
  drawCtx.lineTo(6*s, -8*s);
  // צד ימין – ירידה מהכתף דרך החזה למותן
  drawCtx.quadraticCurveTo(7*s, -2*s, 4.5*s, 2*s);
  // צד ימין – מהמותן לאגן
  drawCtx.quadraticCurveTo(3.5*s, 6*s, 2.5*s, 9*s);
  // תחתית אגן
  drawCtx.quadraticCurveTo(0, 12*s, -2.5*s, 9*s);
  // צד שמאל – אגן למותן
  drawCtx.quadraticCurveTo(-3.5*s, 6*s, -4.5*s, 2*s);
  // צד שמאל – מותן לחזה ולכתף
  drawCtx.quadraticCurveTo(-7*s, -2*s, -6*s, -8*s);
  drawCtx.closePath();
  drawCtx.fill();
  drawCtx.stroke();

  // שכבת חולצה מעל הגוף – נראית כמו בגד עם שרוולים וצווארון
  if (clothes && clothes.shirt) {
    let shirtColor = color || '#3b6cff';
    let accent = '#ffffff';
    if (clothes.shirt === 'GalaxyShirt') {
      shirtColor = '#201a4f';
      accent = '#8ab4ff';
    } else if (clothes.shirt === 'ForestShirt') {
      shirtColor = '#1f5c3a';
      accent = '#a6e3b4';
    } else if (clothes.shirt === 'StarterShirt') {
      shirtColor = '#3465a4';
      accent = '#d0e4ff';
    }

    // גוף החולצה
    drawCtx.fillStyle = shirtColor;
    drawCtx.beginPath();
    // קווי מתאר זהים לגוף אבל מעט פנימה כדי לתת תחושה של שכבה
    drawCtx.moveTo(-5.8*s, -8*s);
    drawCtx.lineTo(5.8*s, -8*s);
    drawCtx.quadraticCurveTo(6.8*s, -2*s, 4.2*s, 2*s);
    drawCtx.quadraticCurveTo(3.2*s, 5.5*s, 2.2*s, 8.3*s);
    drawCtx.quadraticCurveTo(0, 10.8*s, -2.2*s, 8.3*s);
    drawCtx.quadraticCurveTo(-3.2*s, 5.5*s, -4.2*s, 2*s);
    drawCtx.quadraticCurveTo(-6.8*s, -2*s, -5.8*s, -8*s);
    drawCtx.closePath();
    drawCtx.fill();

    // צווארון V קטן
    drawCtx.strokeStyle = accent;
    drawCtx.lineWidth = 1.2*s;
    drawCtx.beginPath();
    drawCtx.moveTo(-2.2*s, -8*s);
    drawCtx.lineTo(0, -4.5*s);
    drawCtx.lineTo(2.2*s, -8*s);
    drawCtx.stroke();

    // שרוולים קצרים בצידי הכתפיים
    drawCtx.fillStyle = shirtColor;
    // שרוול שמאל
    drawCtx.beginPath();
    drawCtx.moveTo(-6*s, -8*s);
    drawCtx.lineTo(-8*s, -6*s);
    drawCtx.lineTo(-7*s, -3.5*s);
    drawCtx.lineTo(-5.6*s, -5*s);
    drawCtx.closePath();
    drawCtx.fill();
    // שרוול ימין
    drawCtx.beginPath();
    drawCtx.moveTo(6*s, -8*s);
    drawCtx.lineTo(8*s, -6*s);
    drawCtx.lineTo(7*s, -3.5*s);
    drawCtx.lineTo(5.6*s, -5*s);
    drawCtx.closePath();
    drawCtx.fill();

    // דקורציה לפי סוג החולצה
    if (clothes.shirt === 'GalaxyShirt') {
      // כמה "כוכבים" לבנים על החולצה
      ctx.fillStyle = '#e5f0ff';
      const stars = [
        [-2*s, -2*s], [1.5*s, -1*s], [0*s, 1*s],
        [3*s, 0*s], [-3*s, 3*s]
      ];
      stars.forEach(([sx, sy]) => {
        drawCtx.beginPath();
        drawCtx.arc(sx, sy, 0.8*s, 0, Math.PI*2);
        drawCtx.fill();
      });
    } else if (clothes.shirt === 'ForestShirt') {
      // פס אנכי בהיר באמצע
      drawCtx.fillStyle = 'rgba(210, 240, 210, 0.5)';
      drawCtx.beginPath();
      drawCtx.moveTo(-1*s, -8*s);
      drawCtx.lineTo(1*s, -8*s);
      drawCtx.lineTo(1.5*s, 8*s);
      drawCtx.lineTo(-1.5*s, 8*s);
      drawCtx.closePath();
      drawCtx.fill();
    } else if (clothes.shirt === 'StarterShirt') {
      // שני פסים אופקיים בחלק התחתון
      drawCtx.strokeStyle = 'rgba(230, 240, 255, 0.8)';
      drawCtx.lineWidth = 1*s;
      drawCtx.beginPath();
      drawCtx.moveTo(-4.5*s, 5.5*s);
      drawCtx.lineTo(4.5*s, 5.5*s);
      drawCtx.moveTo(-4*s, 7*s);
      drawCtx.lineTo(4*s, 7*s);
      drawCtx.stroke();
    }
  }

  // Head
  drawCtx.beginPath();
  drawCtx.fillStyle = '#ddd';
  drawCtx.strokeStyle = '#222';            // בלי הילה לבנה מיוחדת לשחקן עצמו
  drawCtx.lineWidth = 1.4 * s;
  drawCtx.arc(0, -16*s, 7*s, 0, Math.PI * 2);
  drawCtx.fill();
  drawCtx.stroke();

  // Hat/Helmet / כובע
  if (clothes && clothes.hat === 'DiamondHelmet') {
    drawCtx.fillStyle = '#0ff'; // Cyan
    drawCtx.strokeStyle = '#008b8b';
    drawCtx.lineWidth = 2*s;
    drawCtx.beginPath();
    drawCtx.arc(0, -17*s, 8*s, Math.PI, 0); // Dome
    drawCtx.lineTo(8*s, -12*s); // Side
    drawCtx.lineTo(-8*s, -12*s); // Side
    drawCtx.fill();
    drawCtx.stroke();
    // Shine
    drawCtx.fillStyle = '#e0ffff';
    drawCtx.beginPath(); drawCtx.arc(-3*s, -20*s, 2*s, 0, Math.PI*2); drawCtx.fill();
  } else if (clothes && clothes.hat === 'RoyalHat') {
    // כובע מלכותי
    drawCtx.fillStyle = '#8b0000';
    drawCtx.strokeStyle = '#ffd700';
    drawCtx.lineWidth = 2*s;
    drawCtx.beginPath();
    drawCtx.moveTo(-7*s, -18*s);
    drawCtx.lineTo(0, -22*s);
    drawCtx.lineTo(7*s, -18*s);
    drawCtx.lineTo(7*s, -14*s);
    drawCtx.lineTo(-7*s, -14*s);
    drawCtx.closePath();
    drawCtx.fill();
    drawCtx.stroke();
    // אבנים
    drawCtx.fillStyle = '#00e0ff';
    drawCtx.beginPath(); drawCtx.arc(0, -19*s, 1.4*s, 0, Math.PI*2); drawCtx.fill();
  } else if (clothes && clothes.hat === 'StarterHat') {
    // כובע התחלה פשוט
    drawCtx.fillStyle = '#2c3e50';
    drawCtx.strokeStyle = '#ffffff';
    drawCtx.lineWidth = 1.5*s;
    drawCtx.beginPath();
    drawCtx.arc(0, -17*s, 7*s, Math.PI, 0);
    drawCtx.fill();
    drawCtx.stroke();
  } else if (clothes && clothes.hat === 'SpiderManMask') {
    // מסיכת ספיידרמן – אדומה עם עיניים לבנות גדולות
    // בסיס המסיכה – אדום שמכסה את כל הראש
    drawCtx.fillStyle = '#c41e3a'; // אדום ספיידרמן
    drawCtx.strokeStyle = '#8b0000';
    drawCtx.lineWidth = 1.5*s;
    drawCtx.beginPath();
    // צורה מעוגלת שמכסה את כל הראש
    drawCtx.arc(0, -16*s, 7.5*s, 0, Math.PI * 2);
    drawCtx.fill();
    drawCtx.stroke();
    
    // רשת ספיידרמן – קווים שחורים דקים על פני השטח של המסיכה
    drawCtx.strokeStyle = 'rgba(0, 0, 0, 0.4)'; // שחור שקוף קצת
    drawCtx.lineWidth = 0.5*s;
    drawCtx.globalAlpha = 0.6; // רשת שקופה קצת
    
    // קווים אופקיים – מתעקמים עם צורת הראש
    for (let i = -5; i <= 5; i += 1.5) {
      const y = -16*s + i*s;
      const radius = Math.sqrt(Math.max(0, (7.5*s) * (7.5*s) - (i*s) * (i*s)));
      if (radius > 0) {
        drawCtx.beginPath();
        drawCtx.arc(0, -16*s, radius, Math.PI, 0, false);
    drawCtx.stroke();
      }
    }
    
    // קווים אנכיים – מתעקמים עם צורת הראש
    for (let i = -6; i <= 6; i += 1.5) {
      const x = i*s;
      const distFromCenter = Math.abs(x);
      if (distFromCenter < 7.5*s) {
        const yTop = -16*s - Math.sqrt((7.5*s) * (7.5*s) - distFromCenter * distFromCenter);
        const yBottom = -16*s + Math.sqrt((7.5*s) * (7.5*s) - distFromCenter * distFromCenter);
        drawCtx.beginPath();
        drawCtx.moveTo(x, yTop);
        drawCtx.lineTo(x, yBottom);
        drawCtx.stroke();
      }
    }
    
    drawCtx.globalAlpha = 1.0; // חזרה לשקיפות מלאה
    
    // עיניים לבנות גדולות – צורה אליפטית (מעל הרשת)
    drawCtx.fillStyle = '#ffffff';
    drawCtx.strokeStyle = '#000000';
    drawCtx.lineWidth = 1.2*s;
    // עין שמאל
    drawCtx.beginPath();
    drawCtx.ellipse(-2.5*s, -17.5*s, 2.2*s, 1.8*s, -0.3, 0, Math.PI * 2);
    drawCtx.fill();
    drawCtx.stroke();
    // עין ימין
    drawCtx.beginPath();
    drawCtx.ellipse(2.5*s, -17.5*s, 2.2*s, 1.8*s, 0.3, 0, Math.PI * 2);
    drawCtx.fill();
    drawCtx.stroke();
    
    // אישונים שחורים קטנים בעיניים
    drawCtx.fillStyle = '#000000';
    drawCtx.beginPath();
    drawCtx.ellipse(-2.5*s, -17.5*s, 0.8*s, 0.6*s, -0.3, 0, Math.PI * 2);
    drawCtx.fill();
    drawCtx.beginPath();
    drawCtx.ellipse(2.5*s, -17.5*s, 0.8*s, 0.6*s, 0.3, 0, Math.PI * 2);
    drawCtx.fill();
  } else if (clothes && clothes.hat === 'BirthdayCrown') {
    // כתר יום הולדת מהבהב – אנימציה מהבהבת
    const blinkPhase = Math.sin(phase * 4) * 0.5 + 0.5; // 0-1
    const brightness = 0.5 + blinkPhase * 0.5; // 0.5-1.0
    
    // בסיס הכתר – זהב מהבהב
    drawCtx.fillStyle = `rgba(255, ${Math.floor(215 * brightness)}, 0, ${0.7 + blinkPhase * 0.3})`;
    drawCtx.strokeStyle = `rgba(255, ${Math.floor(200 * brightness)}, 0, 1)`;
    drawCtx.lineWidth = 2*s;
    
    // צורת כתר עם קוצים
    drawCtx.beginPath();
    drawCtx.moveTo(-8*s, -18*s);
    // קוצים מעל
    drawCtx.lineTo(-6*s, -24*s);
    drawCtx.lineTo(-4*s, -20*s);
    drawCtx.lineTo(-2*s, -25*s);
    drawCtx.lineTo(0, -21*s);
    drawCtx.lineTo(2*s, -25*s);
    drawCtx.lineTo(4*s, -20*s);
    drawCtx.lineTo(6*s, -24*s);
    drawCtx.lineTo(8*s, -18*s);
    drawCtx.lineTo(8*s, -14*s);
    drawCtx.lineTo(-8*s, -14*s);
    drawCtx.closePath();
    drawCtx.fill();
    drawCtx.stroke();
    
    // אבנים מהבהבות על הכתר
    const gemColors = ['#ff00ff', '#00ffff', '#ffff00', '#ff00ff'];
    gemColors.forEach((color, i) => {
      const gemX = -6 + i * 4;
      const gemY = -20;
      drawCtx.fillStyle = color;
      drawCtx.globalAlpha = 0.6 + blinkPhase * 0.4;
      drawCtx.beginPath();
      drawCtx.arc(gemX*s, gemY*s, 1.5*s, 0, Math.PI * 2);
      drawCtx.fill();
    });
    drawCtx.globalAlpha = 1.0;
  } else if (clothes && clothes.hat === 'NinjaMask') {
    // מסכת נינג'ה מגניבה – שחורה עם עיניים צרות
    drawCtx.fillStyle = '#1a1a1a'; // שחור כהה
    drawCtx.strokeStyle = '#000000';
    drawCtx.lineWidth = 1.5*s;
    
    // בסיס המסיכה – שחור שמכסה את כל הראש
    drawCtx.beginPath();
    drawCtx.arc(0, -16*s, 7.5*s, 0, Math.PI * 2);
    drawCtx.fill();
    drawCtx.stroke();
    
    // רצועה על הראש – אדומה
    drawCtx.fillStyle = '#8b0000';
    drawCtx.beginPath();
    drawCtx.moveTo(-8*s, -20*s);
    drawCtx.lineTo(8*s, -20*s);
    drawCtx.lineTo(7*s, -18*s);
    drawCtx.lineTo(-7*s, -18*s);
    drawCtx.closePath();
    drawCtx.fill();
    
    // עיניים צרות – חריצים שחורים
    drawCtx.fillStyle = '#000000';
    // עין שמאל
    drawCtx.beginPath();
    drawCtx.ellipse(-2.5*s, -17*s, 1.5*s, 0.4*s, -0.2, 0, Math.PI * 2);
    drawCtx.fill();
    // עין ימין
    drawCtx.beginPath();
    drawCtx.ellipse(2.5*s, -17*s, 1.5*s, 0.4*s, 0.2, 0, Math.PI * 2);
    drawCtx.fill();
    
    // סמל נינג'ה קטן על המצח
    drawCtx.strokeStyle = '#ffffff';
    drawCtx.lineWidth = 1*s;
    drawCtx.beginPath();
    // כוכב נינג'ה פשוט
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2 / 5) - Math.PI / 2;
      const x = Math.cos(angle) * 1.5*s;
      const y = Math.sin(angle) * 1.5*s;
      if (i === 0) drawCtx.moveTo(x, -19*s + y);
      else drawCtx.lineTo(x, -19*s + y);
    }
    drawCtx.closePath();
    drawCtx.stroke();
  }
  // Hair styles – רק אם אין כובע מיוחד
  else {
    const hairStyle = clothes && clothes.hair;
    if (hairStyle === 'HairShortBrown') {
      // שיער קצר חום
      drawCtx.fillStyle = '#5c3b1a';
      drawCtx.beginPath();
      drawCtx.arc(0, -17*s, 7.2*s, Math.PI, 0);
      drawCtx.fill();
      // קצת קווצות מקדימה
      drawCtx.strokeStyle = '#3b2614';
      drawCtx.lineWidth = 1.2*s;
      drawCtx.beginPath(); drawCtx.moveTo(-3*s, -16*s); drawCtx.lineTo(-2*s, -14.5*s); drawCtx.stroke();
      drawCtx.beginPath(); drawCtx.moveTo( 0*s, -16*s); drawCtx.lineTo( 0*s, -14.5*s); drawCtx.stroke();
      drawCtx.beginPath(); drawCtx.moveTo( 3*s, -16*s); drawCtx.lineTo( 2*s, -14.5*s); drawCtx.stroke();
    } else if (hairStyle === 'HairLongBrown') {
      // שיער ארוך – יורד לצדדים
      drawCtx.fillStyle = '#5c3b1a';
      drawCtx.beginPath();
      drawCtx.arc(0, -17*s, 7.5*s, Math.PI, 0);
      drawCtx.fill();
      // גדילים יורדים
      drawCtx.beginPath();
      drawCtx.moveTo(-6*s, -14*s);
      drawCtx.quadraticCurveTo(-7*s, -6*s, -4*s, 0*s);
      drawCtx.quadraticCurveTo(-3*s, -2*s, -3*s, -6*s);
      drawCtx.fill();
      drawCtx.beginPath();
      drawCtx.moveTo(6*s, -14*s);
      drawCtx.quadraticCurveTo(7*s, -6*s, 4*s, 0*s);
      drawCtx.quadraticCurveTo(3*s, -2*s, 3*s, -6*s);
      drawCtx.fill();
    } else if (hairStyle === 'HairSpikyBlue') {
      // שיער בסיס כחול שמכסה את הראש
      drawCtx.fillStyle = '#1565c0';
      drawCtx.beginPath();
      // הראש במרכז -16*s עם רדיוס 7*s → בסיס שיער קצת מעל, רדיוס דומה
      drawCtx.arc(0, -17.2*s, 7.3*s, Math.PI, 0);
      drawCtx.fill();

      // שיער קוצים כחול – קוצים מעל הראש, לא על המצח
      drawCtx.fillStyle = '#1e88e5';
      drawCtx.beginPath();
      drawCtx.moveTo(-6*s, -20*s);
      drawCtx.lineTo(-4*s, -27*s);
      drawCtx.lineTo(-2*s, -20*s);
      drawCtx.lineTo( 0*s, -28*s);
      drawCtx.lineTo( 2*s, -20*s);
      drawCtx.lineTo( 4*s, -27*s);
      drawCtx.lineTo( 6*s, -20*s);
      drawCtx.closePath();
      drawCtx.fill();
    } else {
      // Hair default – כובע שיער בסיסי
      drawCtx.fillStyle = '#3a2a1a';
      drawCtx.beginPath();
      drawCtx.arc(0, -17*s, 7*s, Math.PI, 0);
      drawCtx.fill();
      drawCtx.lineWidth = 1.5*s;
      drawCtx.strokeStyle = '#2a1d12';
      drawCtx.beginPath(); drawCtx.moveTo(-3*s, -16*s); drawCtx.lineTo(-1*s, -14*s); drawCtx.stroke();
      drawCtx.beginPath(); drawCtx.moveTo( 0*s, -16*s); drawCtx.lineTo( 0*s, -14*s); drawCtx.stroke();
      drawCtx.beginPath(); drawCtx.moveTo( 3*s, -16*s); drawCtx.lineTo( 1*s, -14*s); drawCtx.stroke();
    }
  }

  // Eyes – לבן + אישון שחור
  const eyeY = -17*s;
  const eyeOffsetX = 2.4*s;
  // לובן העין
  drawCtx.fillStyle = '#ffffff';
  drawCtx.beginPath(); drawCtx.arc(-eyeOffsetX, eyeY, 1.6*s, 0, Math.PI * 2); drawCtx.fill();
  drawCtx.beginPath(); drawCtx.arc( eyeOffsetX, eyeY, 1.6*s, 0, Math.PI * 2); drawCtx.fill();
  // אישונים
  drawCtx.fillStyle = '#111111';
  const pupilY = eyeY + 0.4*s;
  drawCtx.beginPath(); drawCtx.arc(-eyeOffsetX, pupilY, 0.7*s, 0, Math.PI * 2); drawCtx.fill();
  drawCtx.beginPath(); drawCtx.arc( eyeOffsetX, pupilY, 0.7*s, 0, Math.PI * 2); drawCtx.fill();

  // Nose – קו קצר עם קצוות מעוגלים (בלי "שפיצים" בצדדים)
  drawCtx.save();
  drawCtx.strokeStyle = '#8a5a33';
  drawCtx.lineWidth = 0.6*s;
  drawCtx.lineCap = 'round';
  drawCtx.beginPath();
  drawCtx.moveTo(0, -15.8*s);
  drawCtx.lineTo(0, -15.0*s);
  drawCtx.stroke();
  drawCtx.restore();

  // Mouth – פה עם שיניים ולשון
  const mouthY = -13.6*s;
  const mouthW = 4.4*s;
  const mouthH = 2.4*s;
  // מסגרת הפה
  drawCtx.fillStyle = '#5b2b2b';
  drawCtx.beginPath();
  drawCtx.ellipse(0, mouthY, mouthW/2, mouthH/2, 0, 0, Math.PI * 2);
  drawCtx.fill();

  // שיניים עליונות – פס לבן בחלק העליון
  drawCtx.fillStyle = '#f8f8f8';
  drawCtx.beginPath();
  drawCtx.rect(-mouthW/2 + 0.2*s, mouthY - mouthH/2 + 0.1*s, mouthW - 0.4*s, mouthH/2);
  drawCtx.fill();

  // לשון – חצי עיגול אדמדם בחלק התחתון
  drawCtx.fillStyle = '#d55454';
  drawCtx.beginPath();
  drawCtx.arc(0, mouthY + mouthH/4, mouthW/3, 0, Math.PI, false);
  drawCtx.fill();

  // Arms swing (opposite to legs)
  const armSwing = Math.sin(phase + Math.PI) * 4 * amp * s;
  drawCtx.lineWidth = 3*s;
  drawCtx.strokeStyle = '#ccc';
  
  // Left Arm – מחובר לכתף שמאל של הגוף
  drawCtx.beginPath();
  drawCtx.moveTo(-6*s, -6*s);              // נקודת כתף שמאל על הגוף
  drawCtx.lineTo(-14*s, -2*s + armSwing);  // כף יד שמאל
  drawCtx.stroke();
  // Right Arm – מחובר לכתף ימין של הגוף
  drawCtx.beginPath();
  drawCtx.moveTo( 6*s, -6*s);              // נקודת כתף ימין על הגוף
  drawCtx.lineTo( 14*s, -2*s - armSwing);  // כף יד ימין
  drawCtx.stroke();

  // Held Items (Hand)
  if (clothes && clothes.hand) {
    // מיקום היד הימנית
    drawCtx.save();
    drawCtx.translate(16*s, -0 - armSwing);

    if (clothes.hand === 'SwordOfFire') {
      drawCtx.rotate(-Math.PI/4 + armSwing * 0.1); // Point forward/up
      
      // Hilt
      drawCtx.lineWidth = 2*s;
      drawCtx.strokeStyle = '#444';
      drawCtx.beginPath(); drawCtx.moveTo(0, 2*s); drawCtx.lineTo(0, -2*s); drawCtx.stroke();
      drawCtx.beginPath(); drawCtx.moveTo(-2*s, 0); drawCtx.lineTo(2*s, 0); drawCtx.stroke();
      
      // Blade (Fire)
      drawCtx.fillStyle = '#ff4500'; // OrangeRed
      drawCtx.beginPath();
      drawCtx.moveTo(-1*s, -2*s);
      drawCtx.lineTo(1*s, -2*s);
      drawCtx.lineTo(0, -14*s);
      drawCtx.fill();
      
      // Glow
      drawCtx.shadowColor = '#ffd700';
      drawCtx.shadowBlur = 5*s;
      drawCtx.strokeStyle = '#ffa500';
      drawCtx.stroke();
    } else if (clothes.hand === 'Apple') {
      // תפוח ביד – עיגול אדום קטן
      drawCtx.fillStyle = '#e74c3c';
      drawCtx.beginPath();
      drawCtx.arc(0, -4*s, 3*s, 0, Math.PI*2);
      drawCtx.fill();
      // עלה קטן
      drawCtx.fillStyle = '#2ecc71';
      drawCtx.beginPath();
      drawCtx.ellipse(1.5*s, -7*s, 1.2*s, 0.7*s, -0.4, 0, Math.PI*2);
      drawCtx.fill();
    }

    drawCtx.restore();
  }

  // Offhand Items (Shield)
  if (clothes && clothes.offhand === 'GoldShield') {
    drawCtx.save();
    // Attach to left hand
    drawCtx.translate(-16*s, -0 + armSwing);
    
    drawCtx.fillStyle = '#ffd700';
    drawCtx.strokeStyle = '#daa520';
    drawCtx.lineWidth = 1.5*s;
    
    drawCtx.beginPath();
    drawCtx.arc(0, 4*s, 6*s, 0, Math.PI*2);
    drawCtx.fill();
    drawCtx.stroke();
    
    // Detail
    drawCtx.fillStyle = '#fff';
    drawCtx.beginPath(); drawCtx.arc(0, 4*s, 2*s, 0, Math.PI*2); drawCtx.fill();
    
    drawCtx.restore();
  }

  // Legs walking animation
  const leftAng = Math.sin(phase) * 0.5 * amp;
  const rightAng = Math.sin(phase + Math.PI) * 0.5 * amp;
  drawCtx.lineWidth = 4*s;
  // צבע מכנסיים – ברירת מחדל או פריטי חנות/התחלה
  let legsColor = '#bbb';
  if (clothes && clothes.pants === 'ShadowPants') {
    legsColor = '#222';
  } else if (clothes && clothes.pants === 'SkyPants') {
    legsColor = '#4fa3ff';
  } else if (clothes && clothes.pants === 'StarterPants') {
    legsColor = '#555';
  }
  drawCtx.strokeStyle = legsColor;
  // Left leg
  drawCtx.save();
  drawCtx.translate(-5*s, 10*s);
  drawCtx.rotate(leftAng);
  drawCtx.beginPath(); drawCtx.moveTo(0, 0); drawCtx.lineTo(0, (8 + amp * 2) * s); drawCtx.stroke();
  drawCtx.restore();
  // Right leg
  drawCtx.save();
  drawCtx.translate(5*s, 10*s);
  drawCtx.rotate(rightAng);
  drawCtx.beginPath(); drawCtx.moveTo(0, 0); drawCtx.lineTo(0, (8 + amp * 2) * s); drawCtx.stroke();
  drawCtx.restore();

  drawCtx.restore();
}

// Draw isometric tile
function drawIsometricTile(ctx, tileX, tileY, color, hasWall = false) {
  const { x, y } = tileToScreen(tileX, tileY);
  
  ctx.save();
  ctx.translate(x, y);
  
  // Draw floor tile (diamond shape)
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -TILE_SIZE / 4);
  ctx.lineTo(TILE_SIZE / 2, 0);
  ctx.lineTo(0, TILE_SIZE / 4);
  ctx.lineTo(-TILE_SIZE / 2, 0);
  ctx.closePath();
  ctx.fill();
  
  // Draw tile border
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Draw wall if needed
  if (hasWall) {
    ctx.fillStyle = '#8B7355';
    ctx.beginPath();
    ctx.moveTo(-TILE_SIZE / 2, 0);
    ctx.lineTo(0, -TILE_SIZE / 4);
    ctx.lineTo(TILE_SIZE / 2, 0);
    ctx.lineTo(TILE_SIZE / 2, TILE_SIZE / 2);
    ctx.lineTo(-TILE_SIZE / 2, TILE_SIZE / 2);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = '#6B5B3F';
    ctx.stroke();
  }
  
  ctx.restore();
}

// Draw furniture/decoration on tile
function drawFurniture(ctx, tileX, tileY, type) {
  const { x, y } = tileToScreen(tileX, tileY);
  
  ctx.save();
  ctx.translate(x, y);
  
  if (type === 'sofa') {
    // Draw sofa
    ctx.fillStyle = '#A0522D';
    ctx.fillRect(-TILE_SIZE / 3, -TILE_SIZE / 6, TILE_SIZE * 2 / 3, TILE_SIZE / 3);
    ctx.strokeStyle = '#654321';
    ctx.strokeRect(-TILE_SIZE / 3, -TILE_SIZE / 6, TILE_SIZE * 2 / 3, TILE_SIZE / 3);
  } else if (type === 'table') {
    // Draw table
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(-TILE_SIZE / 4, -TILE_SIZE / 8, TILE_SIZE / 2, TILE_SIZE / 4);
  } else if (type === 'plant') {
    // Draw plant
    ctx.fillStyle = '#228B22';
    ctx.beginPath();
    ctx.arc(0, -TILE_SIZE / 8, TILE_SIZE / 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Rendering - prevent speedhack by capping deltaTime
let lastDrawTime = 0;
function draw() {
  requestAnimationFrame(draw);
  const now = performance.now();
  
  // Prevent speedhack - cap deltaTime and use minimum time between frames
  const timeSinceLastDraw = now - lastDrawTime;
  if (timeSinceLastDraw < 16) return; // Minimum 16ms between frames (~60fps max)
  lastDrawTime = now;
  
  let dt = (now - (lastTime || now)) / 1000;
  // Cap deltaTime to prevent speedhack (max 50ms, min 8ms)
  if (dt > 0.05) dt = 0.05;
  if (dt < 0.008) dt = 0.008;
  lastTime = now;
  
  // עדכון תנועה חלקה
  updateMovement(dt);
  
  // עדכון מצלמה (camera follow)
  updateCamera(dt);
  
  // עדכון מיקום השחקן בשרת (אם משתמשים במערכת החדשה)
  // זה חשוב כדי שהשרת יידע איפה השחקן לאיסוף מטבעות
  const me = players[myId];
  if (me) {
    // קבל את המיקום הנוכחי
    let playerX, playerY;
    const hasNewMovementSystem = playerMovement.currentX !== undefined && playerMovement.currentY !== undefined;
    
    if (hasNewMovementSystem && (playerMovement.isMoving || Math.abs(playerMovement.currentX) > 0.1 || Math.abs(playerMovement.currentY) > 0.1)) {
      playerX = playerMovement.currentX;
      playerY = playerMovement.currentY;
    } else {
      // נסיגה למערכת tiles - גם עדכן את המיקום החדש
      const tileX = me.tileX || 0;
      const tileY = me.tileY || 0;
      const tilePos = tileToScreen(tileX, tileY);
      playerX = tilePos.x;
      playerY = tilePos.y;
      
      // עדכן את המיקום במערכת החדשה (אם לא עודכן)
      if (!hasNewMovementSystem || (!playerMovement.isMoving && Math.abs(playerMovement.currentX) < 0.1 && Math.abs(playerMovement.currentY) < 0.1)) {
        playerMovement.currentX = playerX;
        playerMovement.currentY = playerY;
        playerMovement.targetX = playerX;
        playerMovement.targetY = playerY;
      }
    }
    
    // המרת מיקום עולם ל-tiles (לשיתוף עם השרת)
    const { tileX, tileY } = screenToTile(playerX, playerY);
    if (tileX >= 0 && tileX < ROOM_WIDTH && tileY >= 0 && tileY < ROOM_HEIGHT) {
      const now = Date.now();
      const shouldUpdate = (now - lastPositionUpdateTime) >= POSITION_UPDATE_INTERVAL;
      
      // עדכון tile position בשרת (אם השתנה או אם עבר מספיק זמן)
      if (me.tileX !== tileX || me.tileY !== tileY || (shouldUpdate && playerMovement.isMoving)) {
        me.tileX = tileX;
        me.tileY = tileY;
        // שלח עדכון מיקום לשרת כדי ששחקנים אחרים יראו את התנועה
        socket.emit('player:moveToTile', { tileX, tileY });
        lastPositionUpdateTime = now;
      }
    }
  }

  // Clear
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(CAMERA.zoom, CAMERA.zoom);
  ctx.translate(-CAMERA.x, -CAMERA.y);

  // Background - indoor room color
  ctx.fillStyle = '#E8E8E8';
  ctx.fillRect(-5000, -5000, 10000, 10000);
  
  // Room layout - draw tiles
  const floorColors = ['#F5F5DC', '#F0E68C', '#E6E6FA', '#FFF8DC'];
  
  // Draw floor tiles
  for (let tileY = 0; tileY < ROOM_HEIGHT; tileY++) {
    for (let tileX = 0; tileX < ROOM_WIDTH; tileX++) {
      const colorIndex = (tileX + tileY) % floorColors.length;
      const hasWall = (tileX === 0 || tileX === ROOM_WIDTH - 1 || tileY === 0 || tileY === ROOM_HEIGHT - 1);
      drawIsometricTile(ctx, tileX, tileY, floorColors[colorIndex], hasWall);
    }
  }
  
  // Add some furniture
  drawFurniture(ctx, 3, 3, 'sofa');
  drawFurniture(ctx, 5, 3, 'table');
  drawFurniture(ctx, 7, 5, 'plant');
  drawFurniture(ctx, 12, 4, 'sofa');
  drawFurniture(ctx, 15, 6, 'table');
  
  // Draw hover highlight on tile
  if (hoveredTile) {
    const { x, y } = tileToScreen(hoveredTile.tileX, hoveredTile.tileY);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(120, 200, 255, 0.3)';
  ctx.beginPath();
    ctx.moveTo(0, -TILE_SIZE / 4);
    ctx.lineTo(TILE_SIZE / 2, 0);
    ctx.lineTo(0, TILE_SIZE / 4);
    ctx.lineTo(-TILE_SIZE / 2, 0);
    ctx.closePath();
  ctx.fill();
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
  ctx.restore();
  }

  // Draw collectibles (if any) - using tile coordinates
  const collectibleAnimTime = now * 0.002;
  for (const id in collectibles) {
    const c = collectibles[id];
    const typeInfo = collectibleTypes[c.type];
    if (!typeInfo) continue;
    
    // Convert tile coordinates to screen - must have tileX/tileY
    if (typeof c.tileX !== 'number' || typeof c.tileY !== 'number') continue;
    
    const pos = tileToScreen(c.tileX, c.tileY);
    const screenX = pos.x;
    // Center of the tile in isometric view - the tile center is at screenY (which is the middle of the diamond)
    const screenY = pos.y;
    
    // Animated floating effect - float slightly above the tile center
    const floatY = screenY - 5 + Math.sin(collectibleAnimTime * 2 + screenX * 0.01) * 3;
    const pulse = 1 + Math.sin(collectibleAnimTime * 3 + screenX * 0.01) * 0.2;
    const radius = typeInfo.radius * pulse;
    
    ctx.save();
    // Glow effect
    ctx.shadowColor = typeInfo.color;
    ctx.shadowBlur = 10;
    // Main circle (gold coin)
    ctx.fillStyle = typeInfo.color;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(screenX, floatY, radius, 0, Math.PI * 2);
    ctx.fill();
    // Border
    ctx.strokeStyle = '#FFA500';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Icon (coin emoji)
    ctx.font = `${radius * 1.4}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 4;
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.globalAlpha = 1;
    ctx.fillText(typeInfo.icon, screenX, floatY);
    ctx.restore();
  }

  // סימון יעד תנועה (target marker) - מערכת חדשה
  if (playerMovement.isMoving) {
    const t = performance.now() * 0.003;
    const r = 8 + Math.sin(t) * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(120,200,255,0.9)';
    ctx.fillStyle = 'rgba(120,200,255,0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(playerMovement.targetX, playerMovement.targetY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  
  // סימון יעד ישן (tiles) - לשמירה על תאימות
  if (currentTarget) {
    const { x, y } = tileToScreen(currentTarget.tileX, currentTarget.tileY);
    const t = performance.now() * 0.003;
    const r = 8 + Math.sin(t) * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(120,200,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Draw rotation indicator (arrow showing rotated direction when mouse is over player)
  const myPlayer = players[myId];
  if (myPlayer && isMouseOverPlayer && characterRotation !== undefined) {
    const { x, y } = tileToScreen(myPlayer.tileX || 0, myPlayer.tileY || 0);
    ctx.save();
    ctx.translate(x, y);
    
    // Draw arrow pointing in rotated direction
    const arrowSize = 12;
    const directionAngles = [Math.PI / 2, Math.PI, -Math.PI / 2, 0]; // Down, Left, Up, Right
    const angle = directionAngles[characterRotation];
    
    ctx.strokeStyle = 'rgba(255, 200, 0, 0.9)';
    ctx.fillStyle = 'rgba(255, 200, 0, 0.9)';
    ctx.lineWidth = 2;
    
    // Draw arrow
    ctx.beginPath();
    ctx.rotate(angle);
    ctx.moveTo(0, -arrowSize);
    ctx.lineTo(-arrowSize / 2, -arrowSize / 2);
    ctx.lineTo(arrowSize / 2, -arrowSize / 2);
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();
  }

  // Draw players (sorted by Y position for proper depth)
  const playersToDraw = [];
  for (const id in players) {
    const p = players[id];
    // Don't draw invisible players (except yourself)
    if (p.isInvisible && id !== myId) continue;
    // Don't draw ghost mode players (except yourself - you'll see yourself as transparent)
    if (p.isGhost && id !== myId) continue;
    
    // קבלת מיקום השחקן - מערכת חדשה או ישנה
    let x, y;
    const hasNewMovementSystem = playerMovement.currentX !== undefined && playerMovement.currentY !== undefined;
    
    if (id === myId && hasNewMovementSystem && (playerMovement.isMoving || Math.abs(playerMovement.currentX) > 0.1 || Math.abs(playerMovement.currentY) > 0.1)) {
      // השתמש במערכת התנועה החדשה
      x = playerMovement.currentX;
      y = playerMovement.currentY;
    } else {
      // נסיגה למערכת tiles (לשחקנים אחרים או אם המיקום החדש לא מוגדר)
      const tileX = p.tileX || 0;
      const tileY = p.tileY || 0;
      const tilePos = tileToScreen(tileX, tileY);
      x = tilePos.x;
      y = tilePos.y;
      
      // אם זה השחקן שלי והמיקום החדש לא מוגדר - עדכן אותו
      if (id === myId && (!hasNewMovementSystem || (!playerMovement.isMoving && Math.abs(playerMovement.currentX) < 0.1 && Math.abs(playerMovement.currentY) < 0.1))) {
        playerMovement.currentX = x;
        playerMovement.currentY = y;
        playerMovement.targetX = x;
        playerMovement.targetY = y;
      }
    }
    
    // Smooth position interpolation (רק לשחקנים אחרים)
    if (!renderPos[id]) renderPos[id] = { x, y };
    const rp = renderPos[id];
    if (id === myId && hasNewMovementSystem && (playerMovement.isMoving || Math.abs(playerMovement.currentX) > 0.1 || Math.abs(playerMovement.currentY) > 0.1)) {
      // השחקן שלי - השתמש במיקום המדויק מהמערכת החדשה
      rp.x = x;
      rp.y = y;
    } else {
      // שחקנים אחרים - החלקה
      const alpha = 1 - Math.exp(-SMOOTHING * dt);
      rp.x += (x - rp.x) * alpha;
      rp.y += (y - rp.y) * alpha;
    }
    
    playersToDraw.push({ id, p, rp, tileY: p.tileY || 0 });
  }
  
  // Sort by tileY (back to front for isometric)
  playersToDraw.sort((a, b) => a.tileY - b.tileY);
  
  // Draw each player
  for (const { id, p, rp, tileY } of playersToDraw) {
    const lp = lastPos[id] || { x: rp.x, y: rp.y };
    const vx = rp.x - lp.x;
    const vy = rp.y - lp.y;
    const speed = Math.hypot(vx, vy);
    
    // Better movement detection - check if moving between tiles
    const currentTileX = Math.round((rp.x / (TILE_SIZE / 2) + rp.y / (TILE_SIZE / 4)) / 2);
    const currentTileY = Math.round((rp.y / (TILE_SIZE / 4) - rp.x / (TILE_SIZE / 2)) / 2);
    const targetTileX = p.tileX || 0;
    const targetTileY = p.tileY || 0;
    const { x: targetX, y: targetY } = tileToScreen(targetTileX, targetTileY);
    const distToTarget = Math.hypot(targetX - rp.x, targetY - rp.y);
    const moving = distToTarget > 1 || speed > 0.5;
    
    // חישוב כיוון ואנימציה
    let direction = 0; // Default: down
    let phase = 0;
    let amp = 0;
    
    if (id === myId && (playerMovement.isMoving || playerMovement.currentX !== 0 || playerMovement.currentY !== 0)) {
      // השחקן שלי - השתמש במערכת החדשה
      const isMoving = playerMovement.isMoving;
      const state = playerMovement.animationState;
      
      // חישוב כיוון מתנועה
      if (isMoving) {
        const dx = playerMovement.targetX - playerMovement.currentX;
        const dy = playerMovement.targetY - playerMovement.currentY;
        const angle = Math.atan2(dy, dx);
        
        // המרת זווית לכיוון (0=Down, 1=Left, 2=Up, 3=Right)
        // התאמה למערכת isometric
        if (Math.abs(dx) > Math.abs(dy)) {
          direction = dx > 0 ? 3 : 1; // Right or Left
        } else {
          direction = dy > 0 ? 0 : 2; // Down or Up
        }
      } else {
        // במנוחה - השתמש בכיוון האחרון
        direction = p.lastDirection !== undefined ? p.lastDirection : 0;
      }
      
      // אנימציה לפי מצב
      if (state === 'WALK') {
        phase = playerMovement.animationFrame;
        amp = 0.6; // אמפליטודה להליכה
      } else {
        phase = playerMovement.animationFrame;
        amp = 0; // אין תנועה במנוחה
      }
      
      // שמירת כיוון
      players[id].lastDirection = direction;
    } else {
      // שחקנים אחרים - השתמש במערכת הישנה
      // Calculate direction from tile movement (for isometric sprite)
      if (moving && (targetTileX !== currentTileX || targetTileY !== currentTileY)) {
        const deltaX = targetTileX - currentTileX;
        const deltaY = targetTileY - currentTileY;
        
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          direction = deltaX > 0 ? 3 : 1;
        } else {
          direction = deltaY > 0 ? 0 : 2;
        }
      } else {
        direction = p.lastDirection !== undefined ? p.lastDirection : 0;
      }
      
      // Animate walking (old system)
      const freq = moving ? 8 : 0;
      walkPhase[id] = (walkPhase[id] || 0) + freq * dt;
      phase = walkPhase[id] || 0;
      amp = moving ? Math.min(distToTarget / 10, 1) * 0.6 : 0;
      
      if (!players[id].lastDirection) players[id].lastDirection = direction;
      players[id].lastDirection = direction;
    }

    // If this is me and I'm in ghost mode, draw with transparency (so I can see I'm ghost)
    const isMyGhost = (id === myId && p.isGhost);
    if (isMyGhost) {
      ctx.save();
      ctx.globalAlpha = 0.3; // 30% opacity so admin can see they're in ghost mode
    }

    drawHumanoid(rp.x, rp.y, id === myId, p.color, phase, amp, PLAYER_SCALE, p.clothes || {});

    if (isMyGhost) {
      ctx.restore(); // Restore opacity after drawing player
    }

    // Name label – מתחת לדמות
    ctx.font = `14px system-ui, Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#333';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    const nameY = rp.y + 30 * PLAYER_SCALE;
    // If in ghost mode, make name transparent too
    if (isMyGhost) {
      ctx.save();
      ctx.globalAlpha = 0.3;
    }
    const displayName = p.name || p.username || t('genericPlayer');
    ctx.strokeText(displayName, rp.x, nameY);
    ctx.fillText(displayName, rp.x, nameY);
    if (isMyGhost) {
      ctx.restore(); // Restore opacity after drawing name
    }

    // Admin star מתחת לשם – כוכב צהוב שכולם רואים כאשר isStarred true
    // משתמשים ב-rp (smoothed position) כדי שהכוכב יזוז חלק עם השחקן
    if (p.isStarred) {
      if (isMyGhost) {
        ctx.save();
        ctx.globalAlpha = 0.3; // Transparent star too if in ghost mode
      }
      ctx.save();
      ctx.font = `16px system-ui, Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFD700';
      // הכוכב מצויר מתחת לשם השחקן
      const starY = nameY + 16;
      ctx.fillText('⭐', rp.x, starY);
      ctx.restore();
      if (isMyGhost) {
        ctx.restore();
      }
    }

    // Speech bubble if any (also transparent if in ghost mode)
    const b = bubbles[id];
    if (b) {
      if (now - b.ts < 7000) {
        if (isMyGhost) {
          ctx.save();
          ctx.globalAlpha = 0.3; // Transparent speech bubble too
        }
        drawSpeechBubble(rp.x, rp.y - 36 * PLAYER_SCALE, b.text, CAMERA.zoom);
        if (isMyGhost) {
          ctx.restore();
        }
      } else {
        delete bubbles[id];
      }
    }

    // Save last smoothed pos for next frame
    lastPos[id] = { x: rp.x, y: rp.y };
  }

  // Draw collection effects (floating +points text)
  for (let i = collectionEffects.length - 1; i >= 0; i--) {
    const eff = collectionEffects[i];
    eff.life -= dt * 1.5;
    eff.y += eff.vy * dt;
    eff.vy *= 0.95;
    if (eff.life <= 0) {
      collectionEffects.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.font = `20px system-ui, Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const baseColor = eff.color || '#FFD700';
    const r = parseInt(baseColor.slice(1, 3), 16);
    const g = parseInt(baseColor.slice(3, 5), 16);
    const b = parseInt(baseColor.slice(5, 7), 16);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${eff.life})`;
    ctx.strokeStyle = `rgba(0, 0, 0, ${eff.life * 0.5})`;
    ctx.lineWidth = 2;
    ctx.strokeText(eff.text, eff.x, eff.y);
    ctx.fillText(eff.text, eff.x, eff.y);
    ctx.restore();
  }

  ctx.restore();

  // Subtle vignette light to add depth (screen space)
  const grd = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 50, canvas.width/2, canvas.height/2, Math.max(canvas.width, canvas.height)/1.15);
  grd.addColorStop(0, 'rgba(255,255,255,0.05)');
  grd.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = grd;
  ctx.fillRect(0,0,canvas.width,canvas.height);

  // מיני-מפה
  drawMinimap();
}
requestAnimationFrame(draw);

// Mouse wheel zoom in/out (only when not over player)
canvas.addEventListener('wheel', (e) => {
  // Don't zoom if mouse is over player (rotation takes priority)
  if (isMouseOverPlayer) return;
  
  e.preventDefault();
  const factor = e.deltaY > 0 ? 0.9 : 1.1;
  const newZoom = Math.max(0.8, Math.min(4, CAMERA.zoom * factor)); // Increased max zoom from 2 to 4
  CAMERA.zoom = parseFloat(newZoom.toFixed(3));
}, { passive: false });
