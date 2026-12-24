/**
 * Bản tiếng Anh của chữ trong app. Khóa là câu tiếng Việt đúng như trong code, `{0}`, `{1}`… là chỗ điền số hoặc tên.
 * Sửa câu tiếng Việt trong code thì sửa khóa ở đây; quên thì `npm run typecheck` báo lỗi.
 */
export const en = {
  // Dùng chung
  'Thử lại': 'Try again',
  'Tải lại': 'Reload',
  'Đang tải…': 'Loading…',
  'Chưa tải được': "Couldn't load",
  'Đã có lỗi xảy ra.': 'Something went wrong.',
  'Chưa có gì ở đây': 'Nothing here yet',
  'Quay lại': 'Go back',
  Đóng: 'Close',
  'Đóng ảnh': 'Close photo',
  'Ảnh toàn màn hình': 'Full-screen photo',
  Hủy: 'Cancel',
  Thôi: 'Cancel',
  'Đồng ý': 'OK',
  Xong: 'Done',
  Gửi: 'Send',
  'Chưa thực hiện được': "Couldn't do that",
  'Chưa gửi được': "Couldn't send",
  'Chưa lưu được': "Couldn't save",
  'Chưa xóa được': "Couldn't delete",
  'Mất kết nối mạng, đang xem dữ liệu đã lưu': "You're offline. Showing saved data",
  'Máy chủ đang khởi động, có thể mất tới 1 phút…':
    'The server is starting up. This can take up to 1 minute…',
  'Mạng yếu hoặc máy chủ phản hồi chậm, vui lòng chờ…':
    'Weak connection or slow server. Please wait…',
  'Không có kết nối mạng': 'No internet connection',
  'Bật Wi-Fi hoặc dữ liệu di động. Nội dung sẽ tự tải khi có mạng lại.':
    "Turn on Wi-Fi or mobile data. This will load once you're back online.",
  'Không có mạng. Phần này sẽ tự tải khi có mạng lại.':
    "You're offline. This will load once you're back online.",
  'Không có mạng, chưa tải được khu vực này': "You're offline. Can't load this area",

  // Lỗi kết nối
  'Không có kết nối mạng. Bật Wi-Fi hoặc dữ liệu di động rồi thử lại.':
    'No internet connection. Turn on Wi-Fi or mobile data and try again.',
  'Đã hủy.': 'Cancelled.',
  'Máy chủ phản hồi quá lâu. Thử lại sau.': 'The server took too long to respond. Try again later.',
  'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.':
    "Can't reach the server. Check your connection and try again.",
  'Máy chủ đang khởi động, thử lại sau ít phút.':
    'The server is starting up. Try again in a few minutes.',
  'Phiên đăng nhập đã hết hạn. Đăng nhập lại.': 'Your session has expired. Sign in again.',
  'Đã có lỗi xảy ra. Thử lại sau.': 'Something went wrong. Try again later.',

  // Thời gian, khoảng cách
  'Vừa xong': 'Just now',
  '{0} phút trước': '{0} min ago',
  '{0} giờ trước': '{0} h ago',
  'Hôm nay, {0}': 'Today, {0}',
  'Hôm qua, {0}': 'Yesterday, {0}',
  '30 phút trước': '30 min ago',
  '2 giờ trước': '2 h ago',
  '6 giờ trước': '6 h ago',
  'Hôm qua': 'Yesterday',
  'dưới 10 m': 'less than 10 m',
  ', cách {0}': ', {0} away',

  // Đăng nhập, hồ sơ
  'Tìm lại đồ thất lạc': 'Get lost things back',
  'Xem tin trong trường hoặc đăng món đồ bạn nhặt được. Khi có tin khớp, hai bên xác minh trước khi trao lại đồ.':
    'Browse posts on campus or post something you found. When two posts match, both sides verify before the item is handed back.',
  'Thử lại với Google': 'Try again with Google',
  'Tiếp tục với Google': 'Continue with Google',
  'Google không trả idToken: kiểm tra EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.':
    'Google returned no idToken: check EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.',
  'Máy chưa có Google Play Services nên không đăng nhập Google được.':
    "This device doesn't have Google Play Services, so you can't sign in with Google.",
  'Tên của bạn': 'Your name',
  'Tên này hiện khi bạn đăng tin hoặc nhắn với người nhặt được đồ. Đổi lại được trong hồ sơ.':
    'Shown when you post or message someone who found your item. You can change it later in your profile.',
  'Người khác sẽ thấy như thế này': 'This is what others will see',
  'Tên hiển thị': 'Display name',
  'Từ 2 đến 40 ký tự': '2 to 40 characters',
  'Tên hiển thị dài 2–40 ký tự': 'Display name must be 2–40 characters',
  'Vào Refound': 'Enter Refound',
  'Hồ sơ': 'Profile',
  'Điểm uy tín': 'Reputation',
  'Thêm 10 điểm mỗi lần bạn trả đồ bằng mã QR':
    '10 more points each time you return an item by QR code',
  'Tin của tôi': 'My posts',
  'Bạn chưa đăng tin nào': "You haven't posted anything yet",
  'Nhặt được hay làm mất đồ, đăng lên để Refound giúp tìm.':
    'Found or lost something? Post it and Refound will help.',
  'Đăng tin đầu tiên': 'Create your first post',
  'Giao diện': 'Appearance',
  'Chế độ giao diện': 'Appearance mode',
  'Theo hệ thống': 'System',
  Sáng: 'Light',
  Tối: 'Dark',
  'Ngôn ngữ': 'Language',
  'Tài khoản': 'Account',
  'Đăng xuất': 'Sign out',
  'Xóa tài khoản': 'Delete account',
  'Đang xóa tài khoản…': 'Deleting account…',
  'Gỡ mọi tin bạn đã đăng và không hoàn tác được.':
    "Removes everything you've posted. This can't be undone.",
  'Xóa tài khoản?': 'Delete account?',
  'Mọi tin bạn đã đăng sẽ bị gỡ, tin nhắn bạn đã gửi bị xóa, tên bạn hiện với người khác thành "Người dùng đã xóa". Không hoàn tác được.\n\nBạn sẽ chọn lại tài khoản Google để xác nhận.':
    'All your posts will be removed, messages you sent will be deleted, and others will see your name as "Deleted user". This can\'t be undone.\n\nYou\'ll choose your Google account again to confirm.',
  'Chưa xóa được tài khoản': "Couldn't delete your account",

  // Thông báo
  'Thông báo': 'Alerts',
  'Thông báo Refound': 'Refound notifications',
  '{0} chưa đọc': '{0} unread',
  'Chưa đọc. ': 'Unread. ',
  'Bạn đã đọc hết': "You're all caught up",
  'Đã đọc hết': 'Read all',
  'Xóa hết': 'Delete all',
  'Xóa hết thông báo?': 'Delete all notifications?',
  'Không khôi phục lại được.': "This can't be undone.",
  'Chưa có thông báo': 'No notifications yet',
  'Khi có món giống đồ bạn mất hay có người gửi yêu cầu, thông báo hiện ở đây.':
    'When something like your lost item turns up, or someone sends a claim, it shows here.',
  'Cài đặt thông báo': 'Notification settings',
  'Tắt một loại thì máy không báo nữa, nhưng bạn vẫn xem được trong tab Thông báo.':
    'If you turn a type off, your phone stops alerting you, but you can still see it in the Alerts tab.',
  'Khi có món giống đồ bạn mất, có người báo nhặt được, hoặc có người quét nhãn QR của bạn.':
    'When something like your lost item turns up, someone reports finding it, or someone scans your QR tag.',
  'Gửi, chấp nhận, từ chối, bàn giao xong.': 'Sent, accepted, rejected, handed over.',
  'Tin nhắn': 'Messages',
  'Tin nhắn mới khi đang hẹn trả đồ.': 'New messages while arranging a return.',
  'Hết hạn tin': 'Post expiry',
  'Tin sắp hết hạn hoặc đã hết hạn.': 'When a post is about to expire or has expired.',

  // Khám phá
  'Khám phá': 'Explore',
  'Tất cả': 'All',
  'Nhặt được': 'Found',
  'Bị mất': 'Lost',
  'Lọc loại tin': 'Filter by post type',
  'Bản đồ nhiệt': 'Heatmap',
  'Tắt bản đồ nhiệt': 'Turn off heatmap',
  'Bản đồ nhiệt nơi hay mất đồ': 'Heatmap of where things get lost',
  'Bộ lọc, đang lọc: {0}': 'Filters, active: {0}',
  'Lọc theo loại đồ và thời gian': 'Filter by item type and time',
  'Đang lọc: {0}. Chạm để đổi bộ lọc': 'Filtering: {0}. Tap to change filters',
  'Xem dạng danh sách': 'Show as list',
  'Xem trên bản đồ': 'Show on map',
  'Thời gian nhặt được / làm mất': 'When it was found / lost',
  'Mọi lúc': 'Any time',
  '24 giờ qua': 'Last 24 hours',
  '7 ngày qua': 'Last 7 days',
  '30 ngày qua': 'Last 30 days',
  'Loại đồ': 'Item type',
  'Mọi loại': 'All types',
  'Chưa tải được danh mục. Chạm để thử lại.': "Couldn't load item types. Tap to try again.",
  'Bỏ lọc': 'Clear filters',
  'Nơi hay mất đồ': 'Where things get lost',
  Ít: 'Few',
  Nhiều: 'Many',
  'Khung giờ': 'Time of day',
  'Cả ngày': 'All day',
  '{0}–{1} giờ': '{0}:00–{1}:00',
  'Tìm địa chỉ trên bản đồ': 'Find an address on the map',
  'Xóa ô tìm địa chỉ': 'Clear address search',
  'Đang tìm địa chỉ…': 'Finding address…',
  'Chưa tìm được địa chỉ. Kiểm tra mạng rồi thử lại.':
    "Couldn't look up the address. Check your connection and try again.",
  'Không tìm thấy địa chỉ này. Thử thêm số nhà, tên đường hoặc quận.':
    'Address not found. Try adding a house number, street or district.',
  'Cách tâm bản đồ {0}': '{0} from map center',
  'Đang tải bản đồ nhiệt…': 'Loading heatmap…',
  'Chưa tải được bản đồ nhiệt · Chạm để thử lại': "Couldn't load heatmap · Tap to try again",
  'Chưa đủ dữ liệu: chỉ hiện nơi có từ 3 tin trở lên':
    'Not enough data: only places with 3 or more posts are shown',
  'Đang tải tin…': 'Loading posts…',
  'Chưa tải được tin · Chạm để thử lại': "Couldn't load posts · Tap to try again",
  'Không có tin nào khớp bộ lọc trong khu vực này': 'No posts match your filters in this area',
  'Chưa có tin nào trong khu vực này': 'No posts in this area yet',
  'Về vị trí của tôi': 'Go to my location',
  'Tin nhặt được': 'Found post',
  'Tin bị mất': 'Lost post',
  'Không có tin nào khớp bộ lọc': 'No posts match your filters',
  'Thử chọn loại đồ khác hoặc khoảng thời gian dài hơn.':
    'Try another item type or a longer time range.',
  'Chưa có tin nào': 'No posts yet',
  'Chưa ai báo mất đồ. Hy vọng sẽ luôn như vậy.':
    "Nobody has reported a lost item. Let's hope it stays that way.",
  'Nhặt được gì trong trường? Đăng lên để chủ nhân tìm thấy.':
    'Found something on campus? Post it so the owner can find it.',
  'Mở chi tiết tin': 'Opens the post',

  // Tìm kiếm
  'Tìm kiếm': 'Search',
  'Tìm đồ': 'Find an item',
  'Nhập đặc điểm dễ nhận ra hoặc chọn ảnh món đồ.':
    'Describe what makes it recognisable, or pick a photo.',
  'Bạn đang tìm gì': 'What are you looking for',
  'Tôi bị mất đồ': 'I lost something',
  'Tôi nhặt được đồ': 'I found something',
  'Mô tả': 'Description',
  'Ví dụ: ví da nâu, có thẻ sinh viên': 'E.g. brown leather wallet with a student card',
  'Ví dụ: tai nghe trắng, hộp sạc trầy': 'E.g. white earbuds, scratched charging case',
  'Ảnh (không bắt buộc)': 'Photo (optional)',
  'Mọi nơi': 'Anywhere',
  'Quanh chỗ tôi đứng': 'Near me',
  'Chọn trên bản đồ': 'Pick on map',
  'Đổi chỗ trên bản đồ': 'Change spot on map',
  'Chưa lấy được vị trí': "Couldn't get your location",
  'Bật quyền vị trí cho Refound để tìm quanh chỗ bạn.':
    'Allow Refound to use your location to search nearby.',
  'Tìm món đồ': 'Search',
  'Nhập mô tả hoặc thêm ảnh trước': 'Enter a description or add a photo first',
  'Tìm kiếm ảnh tạm thời không khả dụng. Kết quả dưới đây chỉ dựa trên từ khóa, vị trí và thời gian.':
    'Photo search is temporarily unavailable. These results only use keywords, location and time.',
  'Chưa thấy tin nào khớp': 'No matching posts yet',
  'Đăng tin bị mất để Refound tự báo khi có người nhặt được món giống.':
    'Post it as lost and Refound will tell you when someone finds something similar.',
  'Đăng tin nhặt được để chủ đồ tìm thấy bạn.': 'Post it as found so the owner can find you.',
  'Đăng tin bị mất': 'Post a lost item',
  'Đăng tin nhặt được': 'Post a found item',
  '{0} tin có thể khớp': 'Possible matches: {0}',
  'Mức khớp: {0}. {1}': 'Match: {0}. {1}',
  'Rất giống': 'Very similar',
  'Có thể': 'Possible',
  'Ít khả năng': 'Unlikely',

  // Đăng tin
  'Đăng tin': 'Post',
  'Chọn loại tin cho món đồ của bạn.': 'Choose a post type for your item.',
  'Chụp ảnh, ghi nơi nhặt và đặt một câu hỏi kín để chắc chắn trả đúng chủ.':
    'Take a photo, note where you found it and set a private question so it goes back to the right person.',
  'Mô tả món đồ và khu vực có thể đã làm rơi. Refound sẽ báo khi có tin khớp.':
    "Describe the item and where you may have dropped it. Refound will tell you when there's a match.",
  'Tiếp tục bản nháp đang dở': 'Continues your draft',
  'Có bản nháp đang dở': 'You have an unfinished draft',
  'Quét nhãn QR trên đồ nhặt được': 'Scan the QR tag on an item you found',
  'Đồ nhặt được có dán nhãn QR?': 'Does the item have a QR tag?',
  'Quét nhãn để nhắn thẳng cho chủ, không cần đăng tin.':
    'Scan it to message the owner directly, no post needed.',
  'Đăng đồ nhặt được': 'Post a found item',
  'Đăng đồ bị mất': 'Post a lost item',
  'Bạn nhặt được lúc nào?': 'When did you find it?',
  'Bạn mất đồ khoảng lúc nào?': 'Roughly when did you lose it?',
  'Bạn nhặt được ở đâu?': 'Where did you find it?',
  'Bạn nghĩ đã làm rơi ở đâu?': 'Where do you think you dropped it?',
  'Người khác chỉ thấy khu vực gần đúng (khoảng 100 m) để bảo vệ bạn.':
    'Others only see an approximate area (about 100 m) to protect you.',
  'Chọn điểm giữa khu vực, rồi chọn bán kính bạn đã đi qua.':
    'Pick the middle of the area, then the radius you walked through.',
  'Màu sắc, nhãn hiệu, đặc điểm dễ nhận ra. Đừng ghi chi tiết dùng để xác minh.':
    "Colour, brand, anything recognisable. Don't give away the detail you'll use to verify the owner.",
  'Màu sắc, nhãn hiệu, bên trong có gì. Càng rõ thì gợi ý khớp càng đúng.':
    "Colour, brand, what's inside. The clearer it is, the better the matches.",
  'Ảnh đồ vật': 'Photos of the item',
  'Tin mất giấy tờ, thẻ không kèm ảnh để tránh lộ thông tin cá nhân.':
    "Posts about lost cards or documents can't include photos, to protect personal information.",
  'Ít nhất 1 ảnh, tối đa 4. Che bớt chi tiết riêng tư nếu có.':
    'At least 1 photo, up to 4. Cover any private details.',
  'Ảnh cũ của món đồ (nếu có) giúp đối chiếu chính xác hơn.':
    'An old photo of the item, if you have one, makes matching more accurate.',
  'Không chụp giấy tờ bên trong ví, balo: ảnh của tin này ai cũng xem được.':
    "Don't photograph documents inside the wallet or bag: anyone can see this post's photos.",
  'Thông tin trên thẻ (không bắt buộc)': 'Details on the card (optional)',
  'Không ai xem được, chỉ dùng để tìm đúng chủ. Người khác chỉ thấy chữ cái đầu của họ tên.':
    'Nobody can see this; it only helps find the owner. Others just see the initials.',
  'Ví dụ: Nguyễn Văn An': 'E.g. Nguyễn Văn An',
  'Chỉ nhập 4 ký tự cuối, không nhập cả số.':
    'Enter only the last 4 characters, not the full number.',
  'Ví dụ: 1234': 'E.g. 1234',
  'Ví dụ: Ví da màu nâu, có móc khóa hình gấu': 'E.g. Brown leather wallet with a bear keyring',
  'Ví dụ: Tai nghe trắng, hộp sạc có vết xước': 'E.g. White earbuds, scratched charging case',
  'Câu hỏi xác minh chủ nhân': 'Question to verify the owner',
  'Hỏi điều chỉ chủ thật mới biết. Câu hỏi và đáp án không hiện công khai.':
    "Ask something only the real owner knows. The question and answer aren't shown publicly.",
  'Câu hỏi': 'Question',
  'Ví dụ: Trong ví có những thẻ gì?': 'E.g. Which cards are in the wallet?',
  'Ví dụ: Thẻ sinh viên và thẻ xe buýt': 'E.g. A student card and a bus pass',
  'Họ tên đầy đủ và 4 số cuối trên thẻ là gì?':
    'What are the full name and last 4 digits on the card?',
  'Đối chiếu với thẻ tôi đang giữ': 'Compare with the card I have',
  '4 ký tự cuối MSSV': 'Last 4 characters of the student ID',
  '4 số cuối số thẻ': 'Last 4 digits of the card number',
  '4 số cuối CCCD / hộ chiếu': 'Last 4 digits of the ID card / passport',
  'Bắt đầu lại': 'Start over',
  'Bắt đầu lại?': 'Start over?',
  'Mọi thứ bạn đã nhập trong tin này sẽ bị xóa.':
    "Everything you've entered in this post will be cleared.",
  'Giữ lại': 'Keep',
  'Xóa nháp': 'Delete draft',
  'Đang xử lý ảnh…': 'Processing photos…',
  'Đang đăng…': 'Posting…',
  'Không xử lý được ảnh. Thử bỏ ảnh đó rồi chọn lại.':
    "Couldn't process a photo. Remove it and pick it again.",
  'Không đọc được ảnh sau khi thu nhỏ': "Couldn't read the photo after resizing",
  'Bạn đã đăng tin tương tự': "You've already posted something similar",
  'Bạn có một tin cùng loại với ảnh gần giống, hoặc cùng danh mục, gần chỗ và gần lúc này. Vẫn đăng tin mới?':
    'You have a post of the same kind with a similar photo, or the same item type, place and time. Post anyway?',
  'Xem tin cũ': 'View old post',
  'Vẫn đăng': 'Post anyway',
  'Kiểm tra lại: {0}': 'Check: {0}',

  // Ô và lỗi của form đăng tin
  Ảnh: 'Photos',
  'Thời điểm': 'Time',
  'Vị trí': 'Location',
  'Bán kính': 'Radius',
  'Câu hỏi xác minh': 'Verification question',
  'Đáp án': 'Answer',
  'Xác nhận che ảnh': 'Photo cover confirmation',
  'Họ tên trên thẻ': 'Full name on the card',
  '4 ký tự cuối': 'Last 4 characters',
  'Họ tên tối đa 100 ký tự, có chữ cái': 'Up to 100 characters, with at least one letter',
  'Nhập ít nhất 4 chữ cái không dấu hoặc chữ số': 'Enter at least 4 unaccented letters or digits',
  'Tối đa {0} ảnh': 'Up to {0} photos',
  'Chọn loại đồ': 'Choose an item type',
  'Mô tả dài 5–1000 ký tự': 'Description must be 5–1000 characters',
  'Thời điểm không được ở tương lai': "The time can't be in the future",
  'Chọn vị trí trên bản đồ': 'Pick a location on the map',
  'Thêm ít nhất 1 ảnh đồ vật': 'Add at least 1 photo of the item',
  'Câu hỏi xác minh dài 5–200 ký tự': 'Verification question must be 5–200 characters',
  'Đáp án dài 1–200 ký tự': 'Answer must be 1–200 characters',
  'Vẽ che cho từng ảnh trước khi đăng': 'Cover each photo before posting',
  'Xác nhận bạn đã tô kín thông tin trên ảnh':
    "Confirm you've covered the personal details in the photos",
  'Bán kính khu vực mất phải từ 50 đến 2000 m': 'The radius must be between 50 and 2000 m',
  'Tin mất giấy tờ, thẻ không được kèm ảnh':
    "Posts about lost cards or documents can't include photos",

  // Chọn ảnh, vị trí, vẽ che
  'Thêm ảnh': 'Add photo',
  'Chụp ảnh': 'Take photo',
  'Thư viện': 'Gallery',
  'Chọn từ thư viện': 'Choose from gallery',
  'Ảnh đại diện': 'Main photo',
  'Ảnh chính': 'Main',
  'Ảnh {0}': 'Photo {0}',
  'Bỏ ảnh {0}': 'Remove photo {0}',
  'Chưa có quyền dùng camera': 'No camera permission',
  'Bật quyền camera cho Refound trong Cài đặt để chụp ảnh.':
    'Allow Refound to use the camera in Settings to take photos.',
  'Đổi vị trí': 'Change location',
  'Nơi nhặt được': 'Where it was found',
  'Nơi có thể đã mất': 'Where it may have been lost',
  'Kéo bản đồ để đặt ghim vào đúng chỗ.': 'Drag the map to put the pin in the right place.',
  ' Người khác chỉ thấy khu vực gần đúng.': ' Others only see an approximate area.',
  'Dùng vị trí này': 'Use this location',
  'Không mở được ảnh này để vẽ che.': "Couldn't open this photo to cover it.",
  'Tô kín họ tên, số thẻ, khuôn mặt, mã vạch. Ảnh này ai cũng xem được.':
    'Cover names, card numbers, faces and barcodes. Anyone can see this photo.',
  'Công cụ che': 'Cover tool',
  Bút: 'Pen',
  'Ô chữ nhật': 'Rectangle',
  'Độ dày nét': 'Stroke thickness',
  Mỏng: 'Thin',
  Vừa: 'Medium',
  Dày: 'Thick',
  'Kéo từ một góc sang góc đối diện để tạo ô đen.':
    'Drag from one corner to the opposite one to draw a black box.',
  'Hoàn tác': 'Undo',
  'Lưu các nét che của ảnh này': 'Save the covers on this photo',
  'Ai được xem ảnh': 'Who can see the photos',
  'Ẩn ảnh (khuyên dùng)': 'Hide (recommended)',
  'Hiện ảnh đã che': 'Show covered',
  'Ảnh giấy tờ, thẻ chỉ bạn xem được; người khác chỉ thấy mô tả và gợi ý họ tên đã che.':
    'Only you can see photos of cards and documents; others just see the description and a masked name hint.',
  'Ảnh này ai cũng xem được. Tô kín họ tên, số thẻ, khuôn mặt, mã vạch trên từng ảnh.':
    'Anyone can see these photos. Cover names, card numbers, faces and barcodes on each one.',
  'Thêm ảnh ở trên rồi vẽ che từng ảnh.': 'Add photos above, then cover each one.',
  'Ảnh mọi người sẽ thấy': 'What everyone will see',
  'Bản đã che của ảnh {0}': 'Covered version of photo {0}',
  'Ảnh {0} chưa vẽ che.': "Photo {0} hasn't been covered.",
  'Vẽ lại ảnh {0}': 'Redo photo {0}',
  'Vẽ che ảnh {0}': 'Draw over photo {0}',
  'Tôi đã tô kín họ tên, số thẻ và khuôn mặt': "I've covered names, card numbers and faces",

  // Chi tiết tin, thao tác của chủ tin
  'Chi tiết tin': 'Post details',
  'Ảnh {0} trên {1}, chạm để xem toàn màn hình': 'Photo {0} of {1}, tap to view full screen',
  '· Tin của bạn': '· Your post',
  'Họ tên trên thẻ, đã che: {0}': 'Name on the card, masked: {0}',
  'Tin giấy tờ, thẻ: ảnh đã được người đăng tô che thông tin cá nhân.':
    'Card or document: the poster has covered the personal details in the photos.',
  'Tin giấy tờ, thẻ: ảnh chỉ người đăng xem được, để tránh lộ thông tin cá nhân.':
    'Card or document: only the poster can see the photos, to protect personal information.',
  'Nhặt được lúc': 'Found at',
  'Mất khoảng lúc': 'Lost around',
  'Ở đâu': 'Where',
  'Trong bán kính {0} quanh điểm này': 'Within {0} of this point',
  'Vị trí chính xác, chỉ bạn thấy. Người khác thấy khu vực gần đúng.':
    'Exact location, only visible to you. Others see an approximate area.',
  'Khu vực gần đúng (sai số khoảng 100 m) để bảo vệ người nhặt.':
    'Approximate area (within about 100 m) to protect the finder.',
  'Câu hỏi xác minh · chỉ bạn thấy': 'Verification question · only you can see it',
  'Đáp án:': 'Answer:',
  'Đây là đồ của tôi': 'This is mine',
  'Xem món có thể khớp': 'View possible matches',
  'Tôi nhặt được món này': 'I found this item',
  'Báo cáo tin vi phạm': 'Report this post',
  'Đăng lúc {0}': 'Posted {0}',
  ' · Đang chuẩn bị đối chiếu': ' · Preparing to match',
  'Đang mở': 'Open',
  'Đang xác minh chủ': 'Verifying owner',
  'Đã trả lại': 'Returned',
  'Đã đóng': 'Closed',
  'Hết hạn': 'Expired',
  'Đang kiểm duyệt': 'Under review',
  'Tin đang trong quá trình xác minh chủ nhân nên chưa sửa, đóng hay xóa được.':
    "The owner is being verified, so you can't edit, close or delete this post yet.",
  'Tin đang chờ quản trị viên xem xét nên chưa sửa, đóng hay xóa được.':
    "An admin is reviewing this post, so you can't edit, close or delete it yet.",
  'Bạn đã tìm thấy đồ?': 'Did you find your item?',
  'Tin sẽ chuyển sang "Đã trả lại" và không còn hiện công khai.':
    'The post will be marked "Returned" and no longer shown publicly.',
  Chưa: 'Not yet',
  'Đã tìm thấy': 'Found it',
  'Tôi đã tìm thấy đồ': 'I found my item',
  'Xóa tin': 'Delete post',
  'Đang xóa…': 'Deleting…',
  'Xóa tin này?': 'Delete this post?',
  'Tin sẽ biến mất khỏi danh sách của bạn và của mọi người. Không hoàn tác được.':
    "The post will disappear for you and everyone else. This can't be undone.",
  'Tin đã hết hạn sau 30 ngày không hoạt động. Gia hạn để tin hiện lại và tiếp tục được đối chiếu.':
    'This post expired after 30 days without activity. Renew it to show it again and keep matching.',
  'Gia hạn tin': 'Renew post',
  'Đóng tin': 'Close post',
  'Vì sao bạn đóng tin?': 'Why are you closing this post?',
  'Đã trả đồ cho chủ bên ngoài ứng dụng': 'Returned it to the owner outside the app',
  'Đã gửi đồ cho bảo vệ hoặc phòng quản lý': 'Handed it to security or the office',
  'Đăng nhầm': 'Posted by mistake',
  'Không cần tìm nữa': 'No longer looking for it',

  // Sửa tin
  'Sửa tin': 'Edit post',
  'Bạn chỉ sửa được tin của mình.': 'You can only edit your own posts.',
  'Tin mất giấy tờ, thẻ không được kèm ảnh. Tin này đã có ảnh nên không đổi sang loại này được.':
    "Posts about lost cards or documents can't include photos. This post has photos, so it can't be changed to this type.",
  'Bán kính khu vực': 'Area radius',
  'Đáp án (chỉ bạn thấy)': 'Answer (only you can see it)',
  'Thông tin trên thẻ': 'Details on the card',
  'Sẽ xóa họ tên và 4 ký tự cuối khi lưu.':
    'The name and last 4 characters will be deleted when you save.',
  'Đã nhập trước đó (không hiện lại để giữ kín). Nhập lại cả hai ô để thay.':
    'Already entered (hidden to keep it private). Fill in both fields again to replace it.',
  'Không ai xem được, chỉ dùng để tìm đúng chủ.':
    'Nobody can see this; it only helps find the owner.',
  'Tên in trên thẻ': 'Name printed on the card',
  'Giữ thông tin trên thẻ': 'Keep card details',
  'Xóa thông tin trên thẻ': 'Delete card details',
  'Mọi người đang xem được ảnh đã che của tin này.':
    "Everyone can currently see this post's covered photos.",
  'Sẽ ẩn ảnh khi lưu. Sau đó không hiện lại được.':
    "The photos will be hidden when you save. You can't show them again afterwards.",
  'Ẩn ảnh với mọi người': 'Hide photos from everyone',
  'Vẫn hiện ảnh đã che': 'Keep showing covered photos',
  'Ảnh, vị trí và thời điểm chưa sửa được. Nếu sai, hãy xóa tin rồi đăng lại.':
    "Photos, location and time can't be edited yet. If they're wrong, delete the post and create it again.",
  'Kiểm tra lại các ô báo lỗi': 'Check the highlighted fields',
  'Đang lưu…': 'Saving…',
  'Lưu thay đổi': 'Save changes',

  // Món có thể khớp, báo cho chủ đồ
  'Món có thể khớp': 'Possible matches',
  'Chưa có món nào khớp': 'No matches yet',
  'Hệ thống tự đối chiếu mỗi khi có tin mới và báo cho bạn khi thấy món giống.':
    "Every new post is checked automatically, and we'll tell you when something similar turns up.",
  'Ẩn món này?': 'Hide this item?',
  'Món này sẽ không hiện trong danh sách khớp của cả hai bên nữa.':
    "It will no longer show in either side's matches.",
  'Không phải đồ này': 'Not this one',
  'Chưa ẩn được': "Couldn't hide it",
  'Đã báo cho chủ đồ': 'The owner has been told',
  'Họ sẽ gửi yêu cầu nhận và trả lời câu hỏi kín của bạn.':
    "They'll send a claim and answer your private question.",
  'Chưa báo được': "Couldn't tell the owner",
  'Bạn chưa có tin nhặt được nào đang mở': 'You have no open found posts',
  'Đăng món bạn nhặt được trước, kèm câu hỏi kín, rồi quay lại báo cho chủ đồ.':
    'Post the item you found first, with a private question, then come back to tell the owner.',
  'Chọn tin nhặt được của bạn để gắn vào tin mất này.':
    'Choose which of your found posts to link to this lost post.',
  'Gắn tin này và báo cho chủ đồ': 'Links this post and tells the owner',
  'Báo cho chủ đồ?': 'Tell the owner?',
  'Chủ tin mất sẽ nhận thông báo kèm tin này của bạn.':
    'The owner will get a notification with this post of yours.',
  Báo: 'Tell them',

  // Báo cáo tin
  'Báo cáo tin': 'Report post',
  'Tin này có vấn đề gì?': "What's wrong with this post?",
  'Lừa đảo': 'Scam',
  'Nội dung không phù hợp': 'Inappropriate content',
  'Tin rác, đăng trùng': 'Spam or duplicate',
  Khác: 'Other',
  'Mô tả thêm (không bắt buộc)': 'More details (optional)',
  'Gửi báo cáo': 'Send report',
  'Đã gửi báo cáo': 'Report sent',
  'Cảm ơn bạn. Quản trị viên sẽ xem xét.': 'Thank you. An admin will review it.',

  // Yêu cầu nhận đồ
  'Yêu cầu nhận đồ': 'Claims',
  'Loại yêu cầu': 'Claim type',
  'Tôi gửi': 'Sent by me',
  'Trên đồ tôi nhặt': 'On items I found',
  'Bạn chưa gửi yêu cầu nào': "You haven't sent any claims",
  'Chưa ai gửi yêu cầu': 'No claims yet',
  'Thấy đồ của mình trong tin nhặt được thì bấm "Đây là đồ của tôi".':
    'If you spot your item in a found post, tap "This is mine".',
  'Khi có người nói món bạn nhặt được là của họ, yêu cầu hiện ở đây.':
    'When someone says an item you found is theirs, the claim shows here.',
  'Mở yêu cầu nhận đồ': 'Opens the claim',
  'Chờ người nhặt trả lời': 'Waiting for the finder',
  'Đã chấp nhận, đang hẹn trả': 'Accepted, arranging the return',
  'Không được chấp nhận': 'Not accepted',
  'Đã hủy': 'Cancelled',
  'Đã trả xong': 'Returned',
  'Đang chờ quản trị viên xem xét': 'Waiting for an admin to review',
  'Người gửi': 'Claimant',
  'Người nhặt được': 'Finder',
  '· uy tín {0}': '· reputation {0}',
  'Câu hỏi kín': 'Private question',
  'Câu trả lời của người gửi': "Claimant's answer",
  'Câu trả lời của bạn': 'Your answer',
  'Câu hỏi của người nhặt được': "The finder's question",
  'Người nhặt được sẽ đọc câu trả lời và quyết định trả đồ cho bạn hay không.':
    'The finder will read your answer and decide whether to return the item to you.',
  'Gửi yêu cầu': 'Send claim',
  'Trả lời sai nhiều lần thì bạn sẽ không gửi tiếp được cho tin này.':
    "After several wrong answers you can't send more claims for this post.",
  'Lý do từ chối': 'Reason for rejecting',
  'Từ chối yêu cầu': 'Reject claim',
  'Người gửi sẽ thấy lý do này.': 'The claimant will see this reason.',
  'Lý do hủy': 'Reason for cancelling',
  'Hủy hẹn trả': 'Cancel the return',
  'Tin sẽ mở lại để người khác gửi yêu cầu.': 'The post will reopen so others can send claims.',
  'Vì sao bạn nghĩ đây không phải chủ / không phải đồ của bạn?':
    "Why do you think this isn't the owner / isn't your item?",
  'Gửi cho quản trị viên': 'Send to an admin',
  'Quản trị viên sẽ xem xét; cuộc trò chuyện bị khóa.':
    'An admin will review it; the chat will be locked.',
  'Vì sao không quét được mã?': "Why couldn't you scan the code?",
  'Xác nhận đã trả': 'Confirm return',
  'Tự xác nhận không được cộng điểm uy tín.': "Confirming it yourself doesn't earn reputation.",
  'Vị trí chính xác nơi nhặt được': 'Exact place it was found',
  'Báo người kia vi phạm': 'Report the other person',
  'Chấp nhận, đây là chủ': 'Accept, this is the owner',
  'Chấp nhận yêu cầu này?': 'Accept this claim?',
  'Người gửi sẽ thấy vị trí chính xác và ảnh, hai bên nhắn tin hẹn trả. Các yêu cầu khác vẫn chờ.':
    'The claimant will see the exact location and photos, and you can message to arrange the return. Other claims keep waiting.',
  'Chấp nhận': 'Accept',
  'Không đúng, từ chối': 'Wrong, reject',
  'Hiện mã QR để trả đồ': 'Show QR code to return the item',
  'Quét mã QR nhận đồ': 'Scan QR code to collect the item',
  'Nhắn tin hẹn gặp': 'Message to arrange a meeting',
  'Xem lại tin nhắn': 'View messages',
  'Đã trả nhưng không quét được mã': "Returned, but couldn't scan the code",
  'Rút yêu cầu': 'Withdraw claim',
  'Rút yêu cầu?': 'Withdraw claim?',
  'Lần rút không bị tính là trả lời sai.': "Withdrawing doesn't count as a wrong answer.",
  Rút: 'Withdraw',
  'Người này không phải chủ': "This person isn't the owner",
  'Đây không phải đồ của tôi': "This isn't my item",

  // Trả đồ bằng mã QR
  'Trả đồ bằng mã QR': 'Return by QR code',
  'Đưa mã này cho chủ đồ quét khi gặp. Mã hết hạn lúc {0}.':
    'Let the owner scan this code when you meet. It expires at {0}.',
  'Tạo mã mới': 'Create a new code',
  'Cần quyền dùng camera': 'Camera permission needed',
  'Refound chỉ dùng camera để quét mã QR của người nhặt được.':
    "Refound only uses the camera to scan the finder's QR code.",
  'Cho phép camera': 'Allow camera',
  'Đây không phải mã trả đồ của yêu cầu này.': "This isn't the return code for this claim.",
  'Đã nhận lại đồ': 'Item returned',
  'Cảm ơn bạn đã dùng Refound.': 'Thank you for using Refound.',
  'Đang xác nhận…': 'Confirming…',
  'Hướng camera vào mã QR trên máy người nhặt được.':
    "Point the camera at the QR code on the finder's phone.",
  'Không thể bàn giao': "Can't hand over",
  'Yêu cầu này không còn ở bước hẹn trả, mã QR không dùng được nữa.':
    'This claim is no longer at the return step, so the QR code no longer works.',
  'Đã trả đồ xong': 'Item handed over',
  'Yêu cầu đã hoàn tất. Cảm ơn bạn!': 'The claim is complete. Thank you!',

  // Trò chuyện
  'Trò chuyện': 'Chat',
  Chat: 'Chat',
  'Chưa có cuộc trò chuyện nào': 'No chats yet',
  'Khi yêu cầu nhận đồ được chấp nhận hoặc có người quét nhãn QR, cuộc trò chuyện hiện ở đây.':
    'Chats appear here when a claim is accepted or someone scans a QR tag.',
  'Bạn: {0}': 'You: {0}',
  '[Ảnh]': '[Photo]',
  'Chưa có tin nhắn': 'No messages yet',
  'Hẹn giờ và chỗ gặp để trả đồ. Đừng gửi số điện thoại hay mật khẩu.':
    "Agree on a time and place to return the item. Don't send phone numbers or passwords.",
  'Chỉ nhắn tin được khi yêu cầu đang được chấp nhận.':
    'You can only message while the claim is accepted.',
  'Nhắn tin…': 'Message…',
  'Nội dung tin nhắn': 'Message text',
  'Gửi tin nhắn': 'Send message',
  'Gửi ảnh': 'Send photo',
  'Gửi vị trí hiện tại': 'Send current location',
  'Gửi vị trí hiện tại?': 'Send your current location?',
  'Người kia sẽ thấy chính xác chỗ bạn đang đứng.':
    'The other person will see exactly where you are.',
  'Bật định vị và cho Refound quyền truy cập vị trí trong Cài đặt.':
    'Turn on location and allow Refound to use it in Settings.',
  'Cuộc trò chuyện đã đóng. Bạn vẫn xem lại được tin nhắn cũ.':
    'This chat is closed. You can still read old messages.',
  'Ảnh trong tin nhắn, chạm để xem lớn': 'Photo in message, tap to enlarge',
  'Đang gửi…': 'Sending…',
  'Vị trí đã chia sẻ': 'Shared location',
  'Vị trí đã chia sẻ, mở trong ứng dụng bản đồ': 'Shared location, open in a maps app',
  'Cách bạn {0}\n': '{0} from you\n',
  'Chạm để mở bản đồ': 'Tap to open the map',

  // Nhãn QR
  'Nhãn QR': 'QR tag',
  'Nhãn QR của tôi': 'My QR tags',
  'Nhãn của tôi': 'My tags',
  'In nhãn và dán lên đồ hay mang theo. Ai nhặt được chỉ cần quét là nhắn được cho bạn, không ai thấy tên hay số điện thoại của nhau.':
    "Print tags and stick them on things you carry. Whoever finds one can scan it to message you, and neither of you sees the other's name or phone number.",
  'Tên món đồ': 'Item name',
  'Chỉ bạn thấy tên này, người quét không thấy.':
    'Only you see this name, not the person scanning.',
  'Ví dụ: Balo xanh, chìa khóa xe': 'E.g. Blue backpack, bike keys',
  'Tạo nhãn': 'Create tag',
  'Chưa tạo được nhãn': "Couldn't create the tag",
  'Chưa có nhãn nào': 'No tags yet',
  'Tạo nhãn đầu tiên cho món đồ bạn sợ làm rơi nhất.':
    "Create your first tag for the thing you'd hate to lose most.",
  'Chưa ai quét': 'Not scanned yet',
  'Đã quét {0} lần · gần nhất {1}': 'Scans: {0} · latest {1}',
  'Mã QR của nhãn {0}': 'QR code of tag {0}',
  'Nhặt được? Quét để báo chủ · Refound': 'Found this? Scan to tell the owner · Refound',
  'Chụp màn hình rồi in, dán lên {0}. Người nhặt quét bằng app Refound hoặc camera điện thoại.':
    'Take a screenshot, print it and stick it on: {0}. The finder can scan it with Refound or a phone camera.',
  'Lời nhắn từ người nhặt': 'Messages from finders',
  'Chưa ai quét nhãn này. Khi có người quét, bạn sẽ nhận được thông báo.':
    "Nobody has scanned this tag. You'll get a notification when someone does.",
  ' · vị trí lúc quét': ' · location when scanned',
  ' · không gửi vị trí': ' · no location sent',
  'Trò chuyện với người nhặt': 'Chat with the finder',
  'Trò chuyện về nhãn QR': 'QR tag chat',
  'Gỡ nhãn': 'Remove tag',
  'Gỡ nhãn này?': 'Remove this tag?',
  'Nhãn đã in sẽ không dùng được nữa, lời nhắn cũ cũng bị xóa. Không hoàn tác được.':
    "The printed tag will stop working and its old messages will be deleted. This can't be undone.",
  'Chưa gỡ được nhãn': "Couldn't remove the tag",
  'Quét nhãn QR': 'Scan QR tag',
  'Không tìm thấy mã QR trong ảnh.': 'No QR code found in the photo.',
  'Đây không phải nhãn Refound.': "This isn't a Refound tag.",
  'Không đọc được ảnh này, thử ảnh khác.': "Couldn't read this photo, try another one.",
  'Chọn ảnh có mã QR': 'Choose a photo with a QR code',
  'Refound chỉ dùng camera để quét nhãn QR dán trên đồ. Bạn cũng có thể chọn ảnh đã chụp nhãn.':
    'Refound only uses the camera to scan QR tags on items. You can also choose a photo of the tag.',
  'Hướng camera vào nhãn QR Refound dán trên món đồ.':
    'Point the camera at the Refound QR tag on the item.',
  'Mã QR không hợp lệ': 'Invalid QR code',
  'Mã này không phải nhãn Refound hoặc bị hỏng. Thử quét lại.':
    "This code isn't a Refound tag or is damaged. Try scanning again.",
  'Quét lại': 'Scan again',
  'Báo cho chủ món đồ': 'Tell the owner',
  'Bạn vừa quét nhãn của một món đồ': "You've scanned an item's tag",
  'Chủ món đồ sẽ nhận được lời nhắn và có thể trả lời bạn. Hai bên không thấy tên hay thông tin liên lạc của nhau.':
    "The owner will get your message and can reply. Neither of you sees the other's name or contact details.",
  'Lời nhắn': 'Message',
  'Nói chủ đồ biết bạn để đồ ở đâu, hoặc hẹn trả thế nào.':
    'Tell the owner where you left it, or how to arrange the return.',
  'Ví dụ: Mình nhặt ở thư viện, đã gửi phòng bảo vệ khu A':
    'E.g. Found it in the library, left it with security in block A',
  'Gửi kèm vị trí hiện tại': 'Include my current location',
  'Đang lấy vị trí…': 'Getting location…',
  'Gửi cho chủ món đồ': 'Send to the owner',

  // Quản trị
  'Quản trị': 'Admin',
  'Hàng chờ quản trị': 'Admin queue',
  Tin: 'Post',
  'Tin{0}': 'Posts{0}',
  'Yêu cầu{0}': 'Claims{0}',
  'Bị khóa{0}': 'Locked{0}',
  'Không có tài khoản nào bị khóa': 'No locked accounts',
  'Không có tin nào bị báo cáo': 'No reported posts',
  'Không có yêu cầu nào cần xử lý': 'No claims to handle',
  'Người nhặt': 'Finder',
  'Người nhận:': 'Claimant:',
  'Người nhặt:': 'Finder:',
  'Một bên': 'One side',
  '{0} báo:': '{0} reported:',
  'Tranh chấp': 'Dispute',
  'Hủy hẹn, có báo vi phạm': 'Cancelled, violation reported',
  'Lỗi {0}': '{0} at fault',
  '{0} vi phạm?': 'Did {0} break the rules?',
  'Người này bị trừ 10 điểm uy tín, yêu cầu bị hủy.':
    'This person loses 10 reputation and the claim is cancelled.',
  'Không ai sai': 'Nobody at fault',
  'Đóng tranh chấp?': 'Close the dispute?',
  'Yêu cầu bị hủy, không ai bị trừ điểm.': 'The claim is cancelled and nobody loses points.',
  'Đóng báo cáo': 'Close report',
  'Đóng báo cáo?': 'Close the report?',
  'Báo cáo rời hàng chờ, không ai bị trừ điểm.':
    'The report leaves the queue and nobody loses points.',
  'Khóa {0}': 'Lock {0}',
  'Khóa {0}?': 'Lock {0}?',
  'Người này bị đăng xuất ngay và không dùng app được cho tới khi mở khóa.':
    "This person is signed out immediately and can't use the app until unlocked.",
  'Mở khóa': 'Unlock',
  'Mở khóa {0}?': 'Unlock {0}?',
  'Người này đăng nhập và dùng app lại được ngay.':
    'This person can sign in and use the app again right away.',
  'Uy tín {0}': 'Reputation {0}',
  '{0} báo cáo': 'Reports: {0}',
  'người dùng': 'a user',
  'người đăng': 'the poster',
  'Đăng bởi {0}': 'Posted by {0}',
  'và {0} báo cáo khác': 'and {0} more',
  'Xem tin': 'View post',
  'Khôi phục tin': 'Restore post',
  'Khôi phục tin?': 'Restore the post?',
  'Tin hiện lại cho mọi người và người đăng được báo.':
    'The post is shown to everyone again and the poster is told.',
  'Báo cáo sai': 'Wrong report',
  'Bỏ qua các báo cáo?': 'Dismiss the reports?',
  'Tin giữ nguyên, các báo cáo này rời hàng chờ.':
    'The post stays as it is and these reports leave the queue.',
  'Gỡ tin': 'Remove post',
  'Gỡ tin?': 'Remove the post?',
  'Tin bị đóng, người đăng bị trừ 10 điểm uy tín và được báo.':
    'The post is closed, and the poster loses 10 reputation and is told.',
  'Khóa người đăng': 'Lock poster',

  // Giới thiệu, quyền riêng tư, điều khoản (nội dung ở `legal.ts`)
  'Thông tin': 'Information',
  'Về Refound': 'About Refound',
  'Quyền riêng tư': 'Privacy',
  'Điều khoản sử dụng': 'Terms of service',
  'Có hiệu lực từ {0}': 'Effective {0}',
  'Phiên bản {0}': 'Version {0}',
  'Liên hệ': 'Contact',
  'Refound không lưu email của bạn. Khi tiếp tục, bạn đồng ý với hai văn bản dưới đây.':
    'Refound does not store your email. By continuing, you agree to the two documents below.',
};
