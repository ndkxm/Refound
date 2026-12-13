// Kiểu dữ liệu từ server, khớp DTO Java (06 §6.2). Viết tay cho tới khi sinh được từ OpenAPI (ghi chú S06).

/** `MeDto` (auth/application/MeDto.java). */
export type Me = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  role: 'user' | 'admin';
  reputation: number;
  authProvider: string;
  notificationPrefs: { match: boolean; claim: boolean; chat: boolean; expiry: boolean };
};

/** `LoginResult` của `POST /auth/firebase`. */
export type LoginResult = { token: string; user: Me; isNew: boolean };

/** `GET /health`. */
export type Health = { status: 'up'; db?: 'up' | 'down' };

/** Tọa độ WGS84 (`GeoPoint`). */
export type GeoPoint = { lat: number; lng: number };

/** Một ô 100 m của bản đồ nhiệt (`GET /stats/heatmap`), server chỉ trả ô có từ 3 tin. */
export type HeatCell = GeoPoint & { count: number };

export type ItemType = 'found' | 'lost';
export type ItemStatus = 'open' | 'claimed' | 'returned' | 'closed' | 'expired' | 'under_review';

/** `CategoryDto` của `GET /categories`. */
export type Category = { code: string; nameVi: string; sensitive: boolean };

/** `ImageDto`: URL ký hạn 1 giờ, null nếu Storage tạm lỗi lúc ký. */
export type ItemImage = {
  id: string;
  position: number;
  fullUrl: string | null;
  thumbUrl: string | null;
};

/** `ItemSummaryDto`: một dòng danh sách / bản đồ. */
export type ItemSummary = {
  id: string;
  type: ItemType;
  status: ItemStatus;
  category: string;
  sensitive: boolean;
  description: string;
  happenedAt: string;
  publicLocation: GeoPoint;
  radiusM: number | null;
  thumbUrl: string | null;
  createdAt: string;
  /** Gợi ý che bớt họ tên trên giấy tờ, ví dụ `N*** Đ*** K***` (13.3); null nếu không có. */
  idHint: string | null;
  /** Tin giấy tờ hiện ảnh đã vẽ che (13.2). */
  publicImages: boolean;
};

/** `ItemPublicDto`: chi tiết cho người khác, chỉ vị trí công khai (BR-11). */
export type ItemPublic = {
  id: string;
  authorId: string;
  type: ItemType;
  status: ItemStatus;
  category: string;
  sensitive: boolean;
  description: string;
  happenedAt: string;
  publicLocation: GeoPoint;
  radiusM: number | null;
  images: ItemImage[];
  createdAt: string;
  idHint: string | null;
  publicImages: boolean;
};

/** `ItemOwnerDto`: tác giả và admin, có vị trí chính xác. */
export type ItemOwner = ItemPublic & {
  exactLocation: GeoPoint;
  embeddingStatus: 'pending' | 'done' | 'failed';
  closedReason: string | null;
  updatedAt: string;
  lastActivityAt: string;
  /** Đã nhập họ tên / 4 ký tự cuối (server không trả lại chữ gốc). */
  hasIdentity: boolean;
};

/** `GET /items/{id}` trả một trong hai, phân biệt bằng `exactLocation`. */
export type ItemDetail = ItemPublic | ItemOwner;

/** `SecretDto` của `GET /items/{id}/secret` (chỉ tác giả tin found). */
export type ItemSecret = { question: string; answer: string };

/** Trang theo con trỏ; `nextCursor` null là hết. */
export type Page<T> = { items: T[]; nextCursor: string | null };

/** Một kết quả của `POST /search` (`SearchService.Result`): điểm 0..1, điểm thành phần và lý do khớp. */
export type SearchResult = {
  item: ItemSummary;
  score: number;
  components: { v: number; d: number; t: number; c: number };
  reasons: string[];
};

/** `degraded`: Gemini lỗi, server chỉ lọc theo từ khóa, bỏ điểm ảnh/mô tả. */
export type SearchResponse = { results: SearchResult[]; degraded: boolean };

/** `UserPublicDto`: người kia trong claim, không có email hay số điện thoại. */
export type UserPublic = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  reputation: number;
};

export type ClaimStatus =
  'submitted' | 'accepted' | 'rejected' | 'cancelled' | 'completed' | 'disputed';

/** `GET /claims/{id}` (06 §6.2). `exactLocation`, `images` chỉ có khi claim `accepted` hoặc `completed`. */
export type Claim = {
  id: string;
  status: ClaimStatus;
  role: 'claimant' | 'finder' | null;
  item: ItemSummary;
  lostItemId: string | null;
  question: string | null;
  answer: string | null;
  rejectReason: string | null;
  cancelReason: string | null;
  otherParty: UserPublic;
  exactLocation: GeoPoint | null;
  images: ItemImage[] | null;
  createdAt: string;
  updatedAt: string;
};

/** `GET /claims/{id}/messages`: đúng một trong `body`, `imageUrl` (signed URL 1 giờ), `location` khác null. */
export type ChatMessage = {
  id: number;
  mine: boolean;
  body: string | null;
  imageUrl: string | null;
  location: GeoPoint | null;
  createdAt: string;
};

/**
 * Một dòng của `GET /chats`. `id` là id claim hoặc id lượt quét; `title` null với người quét nhãn;
 * `lastType` null khi chưa có tin nào.
 */
export type ChatSummary = {
  kind: 'claim' | 'scan';
  id: string;
  title: string | null;
  lastType: 'text' | 'image' | 'location' | null;
  lastBody: string | null;
  lastMine: boolean;
  lastAt: string;
  unread: boolean;
};

/** Một dòng của `GET /claims`. */
export type ClaimSummary = {
  id: string;
  status: ClaimStatus;
  role: 'claimant' | 'finder';
  item: ItemSummary;
  createdAt: string;
  updatedAt: string;
};

/** Một dòng hộp thư (`GET /notifications`); chữ cố định theo loại, không chứa nội dung tin (BR-04). */
export type AppNotification = {
  id: number;
  type: string;
  title: string;
  body: string;
  payload: { screen: 'claim' | 'item' | 'tag' | 'tag-chat'; id: string };
  readAt: string | null;
  createdAt: string;
};

export type NotificationPage = {
  items: AppNotification[];
  nextCursor: string | null;
  unreadCount: number;
};

export type NotificationPrefs = Me['notificationPrefs'];

/** `GET /items/{id}/matches` (06 §6.2): tin đối ứng có thể khớp, điểm cao trước. */
export type Match = {
  matchId: string;
  otherItem: ItemSummary;
  score: number;
  reasons: string[];
  source: 'auto' | 'finder_report';
};

/** Nhãn QR của mình (`GET /tags`, FR-TAG-01). `code` in vào QR `refound://tag/<code>`. */
export type Tag = {
  id: string;
  label: string;
  code: string;
  createdAt: string;
  scanCount: number;
  lastScanAt: string | null;
};

/** Một lần có người quét nhãn; không có thông tin người quét. */
export type TagScan = {
  id: number;
  message: string;
  location: GeoPoint | null;
  createdAt: string;
};

export type TagDetail = Omit<Tag, 'scanCount' | 'lastScanAt'> & { scans: TagScan[] };
