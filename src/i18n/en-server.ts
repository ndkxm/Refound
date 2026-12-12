/**
 * Bản tiếng Anh của câu do server soạn (`server/src/main/java`): lỗi, thông báo, lý do khớp, danh mục. App tra ở đây
 * lúc hiển thị; câu chưa có thì hiện nguyên tiếng Việt, nên thêm câu mới ở server thì thêm vào đây.
 * `{0}` khớp với số server điền vào. Câu app cũng dùng thì chỉ cần nằm trong `en.ts`.
 */
export const enServer: Record<string, string> = {
  // Danh mục (V202611230900__core_p0.sql)
  'Thẻ sinh viên': 'Student card',
  'CCCD / hộ chiếu': 'ID card / passport',
  'Thẻ ngân hàng': 'Bank card',
  Ví: 'Wallet',
  'Balo, túi': 'Backpack, bag',
  'Chìa khóa': 'Keys',
  'Điện thoại': 'Phone',
  'Tai nghe': 'Headphones',
  'Laptop, máy tính bảng': 'Laptop, tablet',
  'Sạc, cáp': 'Charger, cable',
  'Áo, mũ': 'Clothing, hat',
  'Bình nước': 'Water bottle',
  'Sách, vở': 'Books, notebooks',

  // Lý do khớp (MatchReasons, MatchService)
  'Ảnh/mô tả rất giống': 'Very similar photo/description',
  'Trong khu vực bạn mất': 'In the area you lost it',
  'Cách khu vực mất {0} m': '{0} m from where it was lost',
  'Cùng danh mục': 'Same item type',
  'Đang xử lý ảnh, điểm có thể chưa chính xác': 'Photo still processing, score may be inaccurate',
  'Nhặt gần thời điểm mất': 'Found around the time it was lost',
  'Nhặt chưa tới 1 giờ sau khi mất': 'Found less than 1 h after it was lost',
  'Nhặt {0} giờ sau khi mất': 'Found {0} h after it was lost',
  'Trùng họ tên và 4 số cuối trên thẻ': 'Same name and last 4 digits on the card',
  'Trùng 4 số cuối trên thẻ': 'Same last 4 digits on the card',

  // Thông báo (NotificationType)
  'Có yêu cầu nhận đồ': 'New claim',
  'Có người nói món đồ bạn nhặt được là của họ. Mở để xem câu trả lời.':
    'Someone says the item you found is theirs. Open to see their answer.',
  'Yêu cầu được chấp nhận': 'Claim accepted',
  'Người nhặt được đã xác nhận bạn là chủ. Mở để hẹn nhận lại đồ.':
    "The finder confirmed you're the owner. Open to arrange the return.",
  'Yêu cầu không được chấp nhận': 'Claim not accepted',
  'Mở để xem lý do.': 'Open to see why.',
  'Yêu cầu đã được rút': 'Claim withdrawn',
  'Người gửi đã rút yêu cầu nhận món đồ bạn nhặt được.':
    'The claimant withdrew their claim on the item you found.',
  'Có món giống đồ bạn mất': 'Something like your lost item turned up',
  'Mở để xem món có thể khớp.': 'Open to see the possible match.',
  'Có người có thể đang tìm món bạn nhặt': 'Someone may be looking for the item you found',
  'Có tin báo mất giống món bạn nhặt được. Mở để xem.':
    'A lost post looks like the item you found. Open to see it.',
  'Đã bàn giao xong': 'Handover complete',
  'Món đồ đã được trả lại cho chủ.': 'The item is back with its owner.',
  'Có người báo nhặt được đồ của bạn': 'Someone says they found your item',
  'Mở để xem món họ nhặt được và gửi yêu cầu nhận lại.':
    'Open to see what they found and send a claim.',
  'Yêu cầu đã tự hủy': 'Claim cancelled automatically',
  'Yêu cầu nhận đồ đã tự hủy vì không có hoạt động trong 7 ngày hoặc tin đã hết hạn.':
    'The claim was cancelled because of 7 days without activity or because the post expired.',
  'Tin sắp hết hạn': 'Post about to expire',
  'Tin của bạn sẽ tự ẩn sau 3 ngày nữa nếu không có hoạt động. Mở tin để cập nhật nếu vẫn cần.':
    'Your post will be hidden in 3 days if there is no activity. Open it to update it if you still need it.',
  'Tin đã hết hạn': 'Post expired',
  'Tin đã ẩn sau 30 ngày không có hoạt động. Mở tin để gia hạn nếu vẫn cần.':
    'The post was hidden after 30 days without activity. Open it to renew it if you still need it.',
  'Tin nhắn mới': 'New message',
  'Bạn có tin nhắn mới về món đồ đang hẹn trả.':
    "You have a new message about the item you're arranging to return.",
  'Có người quét nhãn QR của bạn': 'Someone scanned your QR tag',
  'Có thể ai đó đã nhặt được đồ của bạn. Mở để đọc lời nhắn.':
    'Someone may have found your item. Open to read their message.',
  'Tin nhắn mới về nhãn QR': 'New message about a QR tag',
  'Có tin nhắn mới về món đồ dán nhãn QR. Mở để trả lời.':
    'There is a new message about a tagged item. Open to reply.',
  'Tin của bạn đang tạm ẩn': 'Your post is temporarily hidden',
  'Tin bị nhiều người báo cáo nên tạm ẩn để quản trị viên xem xét.':
    'Several people reported the post, so it is hidden until an admin reviews it.',
  'Tin của bạn đã hiện lại': 'Your post is visible again',
  'Quản trị viên đã xem xét và cho tin hiện lại.': 'An admin reviewed the post and restored it.',
  'Tin của bạn đã bị gỡ': 'Your post was removed',
  'Quản trị viên gỡ tin vì vi phạm quy định, bạn bị trừ 10 điểm uy tín.':
    'An admin removed the post for breaking the rules. You lost 10 reputation.',

  // Lý do hủy, từ chối lưu sẵn trong yêu cầu (ClaimService)
  'Tin đã hết hạn.': 'The post expired.',
  'Người đăng đã đóng tin này.': 'The poster closed this post.',
  'Người đăng đã xóa tin này.': 'The poster deleted this post.',
  'Tin đã bị quản trị viên gỡ.': 'An admin removed the post.',
  'Người gửi đã xóa tài khoản.': 'The claimant deleted their account.',
  'Người đăng đã xóa tài khoản.': 'The poster deleted their account.',
  'Món đồ đã được trả cho người khác.': 'The item was returned to someone else.',
  'Quản trị viên đã xử lý tranh chấp.': 'An admin resolved the dispute.',

  // Lỗi chung
  'Máy chủ gặp lỗi, vui lòng thử lại.': 'The server ran into an error. Please try again.',
  'Dữ liệu gửi lên không hợp lệ.': 'The data sent is invalid.',
  'Ảnh quá lớn (tối đa 1 MB).': 'The photo is too large (1 MB max).',
  'Ảnh phải là JPEG': 'The photo must be a JPEG',
  'Ảnh tối đa {0} px mỗi cạnh': 'Photos can be at most {0} px per side',
  'Ảnh đại diện phải là ảnh JPEG.': 'The avatar must be a JPEG.',
  'Ảnh đại diện tối đa {0} px mỗi cạnh.': 'The avatar can be at most {0} px per side.',
  'Con trỏ trang không hợp lệ': 'Invalid page cursor',
  'Con trỏ trang không hợp lệ.': 'Invalid page cursor.',
  'Không thể thực hiện thao tác này ở trạng thái hiện tại.':
    "You can't do this in the current state.",
  'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.':
    'Your session has expired. Please sign in again.',
  'Bạn không có quyền thực hiện thao tác này.': "You don't have permission to do this.",
  'Trạng thái không hợp lệ': 'Invalid status',
  'Vị trí không hợp lệ': 'Invalid location',
  'Vị trí cần đủ lat và lng': 'The location needs both lat and lng',

  // Tài khoản
  'Xác nhận Google không hợp lệ hoặc đã hết hạn, vui lòng thử lại.':
    'The Google confirmation is invalid or has expired. Please try again.',
  'Tài khoản không còn tồn tại.': 'This account no longer exists.',
  'Tài khoản Google vừa chọn không phải tài khoản đang đăng nhập.':
    "The Google account you chose isn't the one you're signed in with.",
  'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn, vui lòng đăng nhập lại.':
    'Your Google sign-in is invalid or has expired. Please sign in again.',
  'Tài khoản đã bị khóa.': 'This account is locked.',
  'Tài khoản đã bị khóa hoặc không còn tồn tại.': 'This account is locked or no longer exists.',
  'Không tìm thấy người dùng.': 'User not found.',
  'Thiếu xác nhận tài khoản Google': 'Google account confirmation is missing',
  'Bạn đang có một bàn giao chưa xong. Hoàn tất hoặc hủy nó trước khi xóa tài khoản.':
    'You have an unfinished handover. Complete or cancel it before deleting your account.',

  // Tin
  'Không tìm thấy tin.': 'Post not found.',
  'Chỉ người đăng tin mới thực hiện được thao tác này.': 'Only the poster can do this.',
  'Chỉ chọn hiện ảnh được lúc đăng tin': 'You can only choose to show photos when posting',
  'Lý do dài 1–200 ký tự': 'The reason must be 1–200 characters',
  'Bạn đã đăng một tin tương tự gần đây.': 'You recently posted something similar.',
  'Tin vừa được thay đổi, vui lòng tải lại.': 'The post just changed. Please reload.',
  'Bạn đã đăng {0} tin trong 24 giờ qua, vui lòng thử lại sau.':
    "You've made {0} posts in the last 24 hours. Please try again later.",
  'Bạn đã nhập thông tin giấy tờ {0} lần trong 24 giờ qua, vui lòng thử lại sau.':
    "You've entered card details {0} times in the last 24 hours. Please try again later.",
  'Không đọc được ảnh để vẽ che': "Couldn't read the photo to cover it",
  'Không tải được ảnh lên, vui lòng thử lại.': "Couldn't upload the photo. Please try again.",
  'Tối đa {0} ảnh': 'Up to {0} photos',
  'Danh mục không hợp lệ': 'Invalid item type',
  'Thiếu thời điểm': 'The time is missing',
  'Tin mất không có câu hỏi xác minh': "Lost posts don't have a verification question",
  'Tin nhặt được không có bán kính': "Found posts don't have a radius",
  'Tin nhặt được cần ít nhất 1 ảnh': 'Found posts need at least 1 photo',
  'Chỉ tin nhặt được giấy tờ, thẻ mới chọn hiện ảnh':
    'Only found posts about cards or documents can choose to show photos',
  'Mỗi ảnh cần được vẽ che': 'Every photo must be covered',
  'Chỉ gửi nét che khi chọn hiện ảnh': 'Covers can only be sent when photos are shown',
  'Nét che không hợp lệ': 'Invalid cover',
  'Chỉ tin giấy tờ, thẻ mới có thông tin nhận diện':
    'Only posts about cards or documents can have card details',
  'Họ tên tối đa {0} ký tự và cần có chữ cái':
    'The name can be at most {0} characters and needs a letter',
  'Cần ít nhất {0} chữ hoặc số cuối trên thẻ':
    'At least the last {0} letters or digits on the card are needed',
  'Mỗi ảnh cần đủ bản lớn và bản nhỏ': 'Each photo needs a large and a small version',

  // Yêu cầu nhận đồ, trò chuyện
  'Câu trả lời dài 1–200 ký tự': 'The answer must be 1–200 characters',
  'Không tìm thấy tin mất này': 'Lost post not found',
  'Bạn đã trả lời sai quá số lần cho phép với tin này.':
    'You have given too many wrong answers for this post.',
  'Tin này vừa ngừng nhận yêu cầu.': 'This post just stopped taking claims.',
  'Bạn đã có một yêu cầu đang chờ với tin này.': 'You already have a claim waiting on this post.',
  'Bạn đã chấp nhận một yêu cầu khác cho tin này.':
    "You've already accepted another claim for this post.",
  'Lý do dài 5–200 ký tự': 'The reason must be 5–200 characters',
  'Lý do dài 10–200 ký tự': 'The reason must be 10–200 characters',
  'Lý do dài 1–500 ký tự': 'The reason must be 1–500 characters',
  'Chỉ quản trị viên xử lý tranh chấp.': 'Only admins can resolve disputes.',
  'Bên vi phạm phải là một bên của yêu cầu': 'The person at fault must be part of the claim',
  'Yêu cầu vừa được thay đổi, vui lòng tải lại.': 'The claim just changed. Please reload.',
  'Mã không đúng hoặc đã hết hạn. Nhờ người nhặt được tạo mã mới.':
    'The code is wrong or has expired. Ask the finder to create a new one.',
  'Không tìm thấy yêu cầu nhận.': 'Claim not found.',
  'Chỉ người nhặt được mới thực hiện được thao tác này.': 'Only the finder can do this.',
  'Chỉ người gửi yêu cầu mới thực hiện được thao tác này.': 'Only the claimant can do this.',
  'Bạn không thể nhận tin do chính mình đăng.': "You can't claim your own post.",
  'Tài khoản quản trị không gửi yêu cầu nhận đồ.': "Admin accounts can't send claims.",
  'Tin mất gắn kèm phải là tin của bạn.': 'The linked lost post must be yours.',
  'Tin này hiện không nhận yêu cầu.': "This post isn't taking claims right now.",
  'Vị trí cần lat, lng hợp lệ và không kèm chữ':
    'The location needs a valid lat and lng, without text',
  'Tin nhắn dài 1–{0} ký tự': 'Messages must be 1–{0} characters',
  'Không tìm thấy cuộc trò chuyện. Có thể chủ đã gỡ nhãn này.':
    'Chat not found. The owner may have removed this tag.',

  // Đối chiếu, tìm kiếm
  'Không tìm thấy tin nhặt được này': 'Found post not found',
  'Chỉ gắn được tin nhặt được của chính bạn.': 'You can only link your own found posts.',
  'Đây là tin của chính bạn.': 'This is your own post.',
  'Một trong hai tin không còn mở.': 'One of the two posts is no longer open.',
  'Không tìm thấy ứng viên khớp.': 'Match not found.',
  'Chọn tin nhặt được của bạn': 'Choose your found post',
  'Tìm kiếm bằng ảnh tạm thời không khả dụng, vui lòng tìm bằng chữ.':
    'Photo search is temporarily unavailable. Please search by text.',
  'Bạn tìm kiếm quá nhiều lần trong ít phút, vui lòng chờ một lát rồi thử lại.':
    "You've searched too many times in a few minutes. Please wait a moment and try again.",
  'Nội dung tìm tối đa {0} ký tự': 'Search text can be at most {0} characters',
  'Bán kính từ 0 đến {0} m': 'The radius must be 0 to {0} m',

  // Báo cáo, quản trị
  'Bạn không thể báo cáo tin của chính mình.': "You can't report your own post.",
  'Bạn đã báo cáo tin này rồi.': "You've already reported this post.",
  'Tin này không có báo cáo nào chờ xử lý.': 'This post has no reports waiting.',
  'Không khóa được tài khoản này (không tồn tại, đã khóa hoặc là quản trị viên).':
    "Can't lock this account (it doesn't exist, is already locked or is an admin).",
  'Tài khoản này không bị khóa.': "This account isn't locked.",
  'Không có báo cáo nào để đóng. Tranh chấp phải chọn bên vi phạm hoặc "Không ai sai".':
    'There is no report to close. For a dispute, choose who is at fault or "Nobody at fault".',
  'Bạn chỉ xem được lịch sử uy tín của chính mình.':
    'You can only see your own reputation history.',
  'Không tìm thấy thông báo.': 'Notification not found.',

  // Nhãn QR
  'Mỗi người tạo tối đa {0} nhãn. Xóa bớt nhãn cũ.':
    'You can have at most {0} tags. Delete some old ones.',
  'Đây là nhãn của bạn. Mở "Nhãn QR của tôi" để xem ai đã quét.':
    'This is your own tag. Open "My QR tags" to see who scanned it.',
  'Bạn vừa nhắn cho chủ nhãn này, vui lòng chờ ít phút rồi gửi tiếp.':
    'You just messaged the owner of this tag. Please wait a few minutes before sending again.',
  'Bạn đã gửi {0} tin mà chủ nhãn chưa trả lời. Chờ chủ nhãn trả lời rồi nhắn tiếp.':
    "You've sent {0} messages without a reply. Wait for the owner to reply before sending more.",
  'Không tìm thấy nhãn.': 'Tag not found.',
  'Nhãn không tồn tại hoặc chủ đã gỡ nhãn này.':
    "This tag doesn't exist or the owner has removed it.",
  'Tên nhãn dài {0}–{1} ký tự': 'Tag names must be {0}–{1} characters',
  'Lời nhắn dài 1–{0} ký tự': 'Messages must be 1–{0} characters',
};
