import type { Language } from '@/stores/language-store';

/**
 * Nội dung các trang Giới thiệu, Quyền riêng tư, Điều khoản. Văn bản dài nên để hai bản cạnh nhau ở đây, không qua `t()`.
 * Mỗi câu mô tả đúng việc code đang làm: đổi cách thu thập, gửi hay xóa dữ liệu thì sửa cả hai ngôn ngữ, `LEGAL_DATE`
 * và `site/`.
 */

/** Ngày hiệu lực của Quyền riêng tư và Điều khoản. */
export const LEGAL_DATE = '13/12/2026';

/** Email hỗ trợ hiện công khai trong app. Để trống thì phần "Liên hệ" chưa hiện; điền trước khi phát hành. */
export const CONTACT_EMAIL = '';

/** Chuỗi là một đoạn văn, mảng là danh sách gạch đầu dòng. */
export type Block = string | string[];
export type LegalDoc = { intro: string; sections: { title: string; body: Block[] }[] };
export type LegalPage = 'about' | 'privacy' | 'terms';

const about: Record<Language, LegalDoc> = {
  vi: {
    intro:
      'Refound giúp sinh viên tìm lại đồ thất lạc trong trường. Bạn đăng món đồ nhặt được hoặc bị mất, app tự đối chiếu các tin với nhau và báo khi có món có thể khớp.',
    sections: [
      {
        title: 'Cách hoạt động',
        body: [
          [
            'Người nhặt đăng ảnh, nơi nhặt và một câu hỏi mà chỉ chủ món đồ trả lời được.',
            'Người mất đăng tin hoặc tìm bằng mô tả, bằng ảnh. App so ảnh, mô tả, khoảng cách và thời gian để gợi ý món có thể khớp.',
            'Người mất trả lời câu hỏi xác minh. Người nhặt đọc câu trả lời và quyết định có trả đồ hay không.',
            'Hai bên nhắn tin hẹn gặp rồi quét mã QR khi trao đồ.',
          ],
        ],
      },
      {
        title: 'Giữ an toàn cho bạn',
        body: [
          [
            'Hai bên nhắn tin trong app, không cần cho nhau email hay số điện thoại.',
            'Ảnh giấy tờ được ẩn mặc định.',
            'Nơi nhặt đồ chỉ hiện gần đúng, trong khoảng 100 m.',
            'Trả đồ bằng mã QR thì người nhặt được cộng điểm uy tín.',
          ],
        ],
      },
      {
        title: 'Ai làm Refound',
        body: [
          'Refound là đồ án môn học do một nhóm sinh viên phát triển. App miễn phí và không có quảng cáo.',
        ],
      },
      {
        title: 'Ghi nhận',
        body: ['Bản đồ: OpenFreeMap, dữ liệu của những người đóng góp OpenStreetMap.'],
      },
    ],
  },
  en: {
    intro:
      'Refound helps students get lost items back on campus. Post something you found or lost, and the app compares posts and tells you when there is a possible match.',
    sections: [
      {
        title: 'How it works',
        body: [
          [
            'The finder posts photos, where the item was found, and a question only the owner could answer.',
            'The person who lost it posts too, or searches by description or photo. The app compares photos, descriptions, distance and time to suggest possible matches.',
            'The person who lost it answers the verification question. The finder reads the answer and decides whether to return the item.',
            'Both sides chat to arrange a meeting, then scan a QR code when the item changes hands.',
          ],
        ],
      },
      {
        title: 'Keeping you safe',
        body: [
          [
            'You chat inside the app, so there is no need to share an email address or phone number.',
            'Photos of cards and documents are hidden by default.',
            'The place an item was found is only shown approximately, to within about 100 m.',
            'Finders earn reputation points when they return an item by QR code.',
          ],
        ],
      },
      {
        title: 'Who makes Refound',
        body: [
          'Refound is a course project built by a group of students. It is free and has no ads.',
        ],
      },
      {
        title: 'Credits',
        body: ['Maps: OpenFreeMap, with data from OpenStreetMap contributors.'],
      },
    ],
  },
};

const privacy: Record<Language, LegalDoc> = {
  vi: {
    intro:
      'Trang này nói Refound lưu những gì về bạn, ai thấy được và bạn xóa bằng cách nào. Chúng tôi không bán dữ liệu và không dùng dữ liệu của bạn để quảng cáo.',
    sections: [
      {
        title: '1. Dữ liệu chúng tôi lưu',
        body: [
          [
            'Tài khoản: mã tài khoản Firebase khi bạn đăng nhập bằng Google, tên hiển thị và ảnh đại diện nếu bạn tải lên. Máy chủ của Refound không lưu email, số điện thoại hay mật khẩu.',
            'Tin bạn đăng: loại tin, danh mục, mô tả, ảnh, thời điểm, vị trí.',
            'Thông tin trên giấy tờ, nếu bạn nhập: họ tên và 4 ký tự cuối được băm một chiều để đối chiếu, không lưu bản gốc. Người khác chỉ thấy chữ cái đầu của họ tên, ví dụ N*** V*** A***.',
            'Xác minh và trả đồ: câu hỏi, đáp án, câu trả lời, yêu cầu nhận đồ, lịch sử bàn giao.',
            'Tin nhắn: chữ, ảnh và vị trí bạn gửi trong chat.',
            'Nhãn QR: tên nhãn bạn đặt, các lượt quét và lời nhắn, vị trí người quét gửi kèm.',
            'Báo cáo vi phạm và điểm uy tín.',
            'Mã thông báo đẩy của thiết bị, để gửi thông báo cho bạn.',
          ],
        ],
      },
      {
        title: '2. Quyền trên điện thoại',
        body: [
          [
            'Vị trí: điền sẵn nơi nhặt hoặc mất đồ, tìm quanh chỗ bạn đứng và gửi vị trí khi bạn bấm chia sẻ. App không theo dõi vị trí khi chạy nền.',
            'Máy ảnh và ảnh: chụp hoặc chọn ảnh món đồ, quét mã QR.',
            'Thông báo: báo món có thể khớp, yêu cầu nhận đồ, tin nhắn. Bạn tắt được từng loại trong Hồ sơ.',
          ],
          'Từ chối quyền nào thì chỉ phần dùng quyền đó không chạy.',
        ],
      },
      {
        title: '3. Ai thấy dữ liệu của bạn',
        body: [
          [
            'Mọi người dùng đã đăng nhập thấy tin, ảnh, tên hiển thị, ảnh đại diện và điểm uy tín của bạn.',
            'Vị trí của tin nhặt được chỉ hiện gần đúng, trong khoảng 100 m. Người được bạn chấp nhận trả đồ thấy vị trí chính xác. Với tin mất, khu vực bạn chọn hiện cho mọi người.',
            'Ảnh gốc của giấy tờ chỉ hiện cho người được bạn chấp nhận và quản trị viên. Nếu bạn chọn hiện ảnh, người khác thấy bản bạn đã tô che.',
            'Đáp án xác minh chỉ bạn đọc được. Câu trả lời của người nhận đồ chỉ hiện cho hai bên.',
            'Tin nhắn chỉ hiện cho hai người trong cuộc trò chuyện. Quản trị viên không đọc được trong app.',
            'Quản trị viên xem được mọi tin, kể cả ảnh gốc, vị trí chính xác và tin đã xóa, để xử lý vi phạm.',
            'Người quét nhãn QR không thấy tên nhãn hay tên bạn, và bạn không thấy ai đã quét.',
          ],
        ],
      },
      {
        title: '4. Dịch vụ bên ngoài',
        body: [
          'Để hoạt động, Refound gửi một phần dữ liệu cho các dịch vụ sau:',
          [
            'Google Firebase: đăng nhập bằng Google và chuyển thông báo đẩy.',
            'Expo: chuyển thông báo đẩy. Thông báo tin nhắn có tên hiển thị của người gửi, không có nội dung tin.',
            'Supabase: lưu cơ sở dữ liệu và ảnh, máy chủ ở Ấn Độ.',
            'Render: chạy máy chủ của app, ở Singapore.',
            'Google Gemini: nhận mô tả và ảnh của tin, cùng chữ và ảnh bạn dùng để tìm kiếm, để đối chiếu. Refound dùng gói miễn phí, nên Google có thể dùng nội dung này để cải thiện sản phẩm và nhân viên của Google có thể xem.',
            'Groq: nhận ảnh của tin để viết mô tả ngắn phục vụ đối chiếu.',
            'OpenFreeMap: tải bản đồ, nên biết địa chỉ IP và vùng bản đồ bạn đang xem.',
            'Dịch vụ địa chỉ của điện thoại (thường là Google): nhận chữ bạn gõ khi tìm địa chỉ trên bản đồ.',
          ],
          'Ảnh trong tin giấy tờ không được gửi cho Gemini hay Groq. Ảnh bạn dùng để tìm kiếm thì luôn gửi cho Gemini, nên đừng tìm bằng ảnh chụp giấy tờ.',
        ],
      },
      {
        title: '5. Lưu bao lâu',
        body: [
          [
            'Tin không có hoạt động trong 30 ngày sẽ hết hạn và không hiện công khai nữa. Bạn gia hạn lại được.',
            'Tin bạn xóa không còn hiện với ai, nhưng dữ liệu của tin vẫn nằm trên máy chủ. Ảnh, câu hỏi và đáp án của tin được xóa hẳn khi bạn xóa tài khoản.',
          ],
        ],
      },
      {
        title: '6. Xóa tài khoản',
        body: [
          'Vào Hồ sơ, chọn Xóa tài khoản. Nếu đang có một lần bàn giao chưa xong, bạn cần hoàn tất hoặc hủy trước.',
          'Những gì bị xóa ngay:',
          [
            'Liên kết với tài khoản Google, tên hiển thị và ảnh đại diện.',
            'Ảnh, câu hỏi xác minh, đáp án và thông tin giấy tờ trong các tin của bạn.',
            'Tin nhắn bạn đã gửi, nhãn QR, hộp thông báo và mã thông báo đẩy.',
          ],
          'Những gì được giữ, dưới tên "Người dùng đã xóa":',
          [
            'Phần chữ và vị trí của các tin đã gỡ, không hiện với người dùng khác.',
            'Yêu cầu nhận đồ, câu trả lời xác minh và lịch sử bàn giao, vì người kia vẫn cần xem lại.',
            'Báo cáo vi phạm, để xử lý tranh chấp.',
          ],
        ],
      },
      {
        title: '7. Quyền của bạn',
        body: [
          'Bạn xem và sửa được tên, ảnh đại diện, tin đăng ngay trong app, và xóa tài khoản bất cứ lúc nào.',
        ],
      },
      {
        title: '8. Trẻ em',
        body: ['Refound dành cho sinh viên, không hướng tới trẻ em dưới 13 tuổi.'],
      },
      {
        title: '9. Khi chính sách thay đổi',
        body: ['Chúng tôi cập nhật trang này và ngày hiệu lực ở đầu trang.'],
      },
    ],
  },
  en: {
    intro:
      'This page explains what Refound stores about you, who can see it and how to delete it. We do not sell your data or use it for advertising.',
    sections: [
      {
        title: '1. What we store',
        body: [
          [
            'Account: your Firebase account ID when you sign in with Google, your display name, and a profile photo if you upload one. Our server does not store your email address, phone number or password.',
            'Your posts: post type, category, description, photos, time and location.',
            'Details on a card or document, if you enter them: the name and last 4 characters are hashed one way for matching, and the originals are not kept. Other people only see the initials, for example N*** V*** A***.',
            'Verification and returns: questions, expected answers, replies, claims and handover history.',
            'Messages: text, photos and locations you send in chat.',
            'QR tags: the name you give a tag, its scans, and any message or location the person scanning sends.',
            'Reports and reputation points.',
            "Your device's push token, so we can send you notifications.",
          ],
        ],
      },
      {
        title: '2. Phone permissions',
        body: [
          [
            'Location: fills in where an item was found or lost, searches around you, and sends your location when you tap share. The app does not track your location in the background.',
            'Camera and photos: take or pick photos of an item, and scan QR codes.',
            'Notifications: possible matches, claims and messages. You can turn off each type in Profile.',
          ],
          'If you refuse a permission, only the features that need it stop working.',
        ],
      },
      {
        title: '3. Who can see your data',
        body: [
          [
            'Everyone signed in can see your posts, photos, display name, profile photo and reputation.',
            'The location of a found item is only shown approximately, to within about 100 m. The person whose claim you accept sees the exact location. For a lost item, everyone can see the area you chose.',
            'Original photos of cards and documents are only shown to the person whose claim you accept and to admins. If you choose to show the photos, other people see the version you covered.',
            'Only you can read the expected answer to your question. A reply from someone claiming the item is only shown to the two of you.',
            'Messages are only shown to the two people in the chat. Admins cannot read them in the app.',
            'Admins can see every post, including original photos, exact locations and deleted posts, to deal with violations.',
            'Someone who scans your QR tag does not see its name or yours, and you do not see who scanned it.',
          ],
        ],
      },
      {
        title: '4. Outside services',
        body: [
          'To work, Refound sends some data to these services:',
          [
            'Google Firebase: Google sign-in and push notification delivery.',
            'Expo: push notification delivery. Message notifications include the display name of the sender, not the message itself.',
            'Supabase: stores the database and photos, on servers in India.',
            'Render: runs our server, in Singapore.',
            'Google Gemini: receives post descriptions and photos, plus the text and photos you search with, for matching. Refound uses the free tier, so Google may use this content to improve its products and Google staff may view it.',
            'Groq: receives post photos to write a short description used for matching.',
            'OpenFreeMap: loads the maps, so it sees your IP address and the map area you are viewing.',
            "Your phone's address service (usually Google): receives the text you type when you search for an address on the map.",
          ],
          'Photos in posts about cards and documents are not sent to Gemini or Groq. A photo you search with is always sent to Gemini, so do not search with a photo of a card or document.',
        ],
      },
      {
        title: '5. How long we keep it',
        body: [
          [
            'A post with no activity for 30 days expires and is no longer public. You can renew it.',
            'A post you delete is no longer shown to anyone, but its data stays on the server. Its photos, question and answer are permanently deleted when you delete your account.',
          ],
        ],
      },
      {
        title: '6. Deleting your account',
        body: [
          'Go to Profile and choose Delete account. If a handover is still in progress, complete or cancel it first.',
          'Deleted right away:',
          [
            'The link to your Google account, your display name and your profile photo.',
            'The photos, verification questions, answers and document details in your posts.',
            'Messages you sent, your QR tags, your notifications and your push tokens.',
          ],
          'Kept, under the name "Deleted user":',
          [
            'The text and location of your removed posts, which other users cannot see.',
            'Claims, verification replies and handover history, because the other person may still need them.',
            'Reports, so that disputes can be handled.',
          ],
        ],
      },
      {
        title: '7. Your choices',
        body: [
          'You can view and edit your name, profile photo and posts in the app, and delete your account at any time.',
        ],
      },
      {
        title: '8. Children',
        body: ['Refound is for students and is not aimed at children under 13.'],
      },
      {
        title: '9. Changes to this policy',
        body: ['We will update this page and the effective date at the top.'],
      },
    ],
  },
};

const terms: Record<Language, LegalDoc> = {
  vi: {
    intro:
      'Khi dùng Refound, bạn đồng ý với các điều khoản dưới đây. Nếu không đồng ý, vui lòng không dùng app.',
    sections: [
      {
        title: '1. Tài khoản',
        body: [
          'Bạn đăng nhập bằng tài khoản Google của chính mình và chịu trách nhiệm về những gì đăng hoặc gửi từ tài khoản đó.',
        ],
      },
      {
        title: '2. Khi đăng tin',
        body: [
          [
            'Chỉ đăng đồ bạn thật sự nhặt được hoặc bị mất, mô tả đúng sự thật.',
            'Chỉ dùng ảnh bạn có quyền dùng.',
            'Tô che thông tin cá nhân của người khác trong ảnh, nhất là trên giấy tờ.',
            'Không ghi số điện thoại, email hay địa chỉ nhà vào tin.',
          ],
        ],
      },
      {
        title: '3. Không được làm',
        body: [
          [
            'Nhận đồ không phải của mình, hoặc dò đoán câu trả lời xác minh.',
            'Lừa đảo, quấy rối, đe dọa người khác.',
            'Đăng nội dung trái pháp luật, phản cảm hoặc tin rác.',
            'Dùng app để mua bán hàng hóa.',
            'Can thiệp vào hệ thống, gian lận điểm uy tín hoặc thu thập dữ liệu của người khác.',
          ],
        ],
      },
      {
        title: '4. Trả và nhận đồ',
        body: [
          [
            'Người nhặt tự quyết định có chấp nhận một yêu cầu nhận đồ hay không. Gợi ý khớp của app có thể sai và không phải bằng chứng ai là chủ.',
            'Hãy hẹn ở nơi đông người, kiểm tra món đồ rồi mới quét mã QR.',
            'Nếu bạn nhặt được giấy tờ hoặc đồ có giá trị lớn mà chưa tìm được chủ, hãy giao cho nhà trường hoặc công an.',
          ],
        ],
      },
      {
        title: '5. Kiểm duyệt',
        body: [
          'Bạn báo cáo được tin vi phạm ngay trong app. Tin bị nhiều người báo cáo sẽ tạm ẩn để quản trị viên xem xét. Quản trị viên có thể gỡ tin, trừ điểm uy tín hoặc khóa tài khoản.',
        ],
      },
      {
        title: '6. Nội dung của bạn',
        body: [
          'Nội dung bạn đăng vẫn là của bạn. Bạn cho phép Refound lưu, hiển thị và gửi nội dung đó tới các dịch vụ nêu ở trang Quyền riêng tư, chỉ để app hoạt động.',
        ],
      },
      {
        title: '7. Giới hạn trách nhiệm',
        body: [
          'Refound là đồ án của sinh viên, cung cấp miễn phí và theo hiện trạng. App có thể chậm, gián đoạn hoặc ngừng hoạt động.',
          'Refound chỉ giúp hai bên liên lạc. Chúng tôi không giữ đồ, không xác nhận ai là chủ và không bảo đảm bạn sẽ tìm lại được đồ. Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về thỏa thuận, việc gặp mặt hay mất mát giữa người dùng.',
        ],
      },
      {
        title: '8. Ngừng sử dụng',
        body: ['Bạn xóa tài khoản được bất cứ lúc nào trong Hồ sơ.'],
      },
      {
        title: '9. Thay đổi và luật áp dụng',
        body: [
          'Chúng tôi có thể sửa điều khoản và sẽ cập nhật ngày hiệu lực ở đầu trang. Các điều khoản này theo pháp luật Việt Nam.',
        ],
      },
    ],
  },
  en: {
    intro:
      'By using Refound you agree to the terms below. If you do not agree, please do not use the app.',
    sections: [
      {
        title: '1. Your account',
        body: [
          'Sign in with your own Google account. You are responsible for anything posted or sent from it.',
        ],
      },
      {
        title: '2. When you post',
        body: [
          [
            'Only post items you really found or lost, and describe them truthfully.',
            'Only use photos you have the right to use.',
            "Cover other people's personal details in photos, especially on cards and documents.",
            'Do not put phone numbers, email addresses or home addresses in a post.',
          ],
        ],
      },
      {
        title: '3. What is not allowed',
        body: [
          [
            'Claiming something that is not yours, or guessing at verification answers.',
            'Scamming, harassing or threatening other people.',
            'Posting illegal or offensive content, or spam.',
            'Using the app to buy or sell goods.',
            "Interfering with the system, cheating on reputation points or collecting other people's data.",
          ],
        ],
      },
      {
        title: '4. Returning and collecting items',
        body: [
          [
            'The finder decides whether to accept a claim. Suggested matches can be wrong and do not prove who the owner is.',
            'Meet in a busy place, and check the item before scanning the QR code.',
            'If you find a document or something valuable and cannot find the owner, hand it in to the school or the police.',
          ],
        ],
      },
      {
        title: '5. Moderation',
        body: [
          'You can report a post in the app. A post reported by several people is hidden until an admin reviews it. Admins can remove posts, take away reputation points or lock accounts.',
        ],
      },
      {
        title: '6. Your content',
        body: [
          'What you post remains yours. You allow Refound to store it, show it and send it to the services listed on the Privacy page, only so that the app can work.',
        ],
      },
      {
        title: '7. Limits of our responsibility',
        body: [
          'Refound is a student project, offered free of charge and as is. It may be slow, be interrupted or shut down.',
          'Refound only helps two people get in touch. We do not hold items, confirm who owns them or guarantee that you will get yours back. As far as the law allows, we are not responsible for agreements, meetings or losses between users.',
        ],
      },
      {
        title: '8. Leaving',
        body: ['You can delete your account at any time in Profile.'],
      },
      {
        title: '9. Changes and governing law',
        body: [
          'We may change these terms and will update the effective date at the top. These terms are governed by the laws of Vietnam.',
        ],
      },
    ],
  },
};

export const legal: Record<LegalPage, Record<Language, LegalDoc>> = { about, privacy, terms };
