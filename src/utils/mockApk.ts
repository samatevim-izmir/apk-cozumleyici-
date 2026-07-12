import { ApkFileItem } from "../types";

export interface MockFileContent {
  path: string;
  type: "text" | "binary" | "image";
  content: string; // Base64 or plain string for text
}

export const MOCK_APK_FILES: ApkFileItem[] = [
  {
    id: "1",
    path: "AndroidManifest.xml",
    name: "AndroidManifest.xml",
    dir: "",
    size: 2452,
    type: "metadata",
    extension: "xml",
    isBinary: true,
  },
  {
    id: "2",
    path: "classes.dex",
    name: "classes.dex",
    dir: "",
    size: 4589212,
    type: "code",
    extension: "dex",
    isBinary: true,
  },
  {
    id: "3",
    path: "classes2.dex",
    name: "classes2.dex",
    dir: "",
    size: 1845920,
    type: "code",
    extension: "dex",
    isBinary: true,
  },
  {
    id: "4",
    path: "resources.arsc",
    name: "resources.arsc",
    dir: "",
    size: 890412,
    type: "metadata",
    extension: "arsc",
    isBinary: true,
  },
  {
    id: "5",
    path: "res/layout/activity_main.xml",
    name: "activity_main.xml",
    dir: "res/layout",
    size: 1543,
    type: "xml",
    extension: "xml",
    isBinary: true,
  },
  {
    id: "6",
    path: "res/layout/fragment_chat.xml",
    name: "fragment_chat.xml",
    dir: "res/layout",
    size: 3412,
    type: "xml",
    extension: "xml",
    isBinary: true,
  },
  {
    id: "7",
    path: "res/layout/item_message.xml",
    name: "item_message.xml",
    dir: "res/layout",
    size: 1120,
    type: "xml",
    extension: "xml",
    isBinary: true,
  },
  {
    id: "8",
    path: "res/drawable-xxhdpi/ic_launcher.png",
    name: "ic_launcher.png",
    dir: "res/drawable-xxhdpi",
    size: 14520,
    type: "image",
    extension: "png",
    isBinary: true,
  },
  {
    id: "9",
    path: "res/drawable-xxhdpi/ic_send.png",
    name: "ic_send.png",
    dir: "res/drawable-xxhdpi",
    size: 2150,
    type: "image",
    extension: "png",
    isBinary: true,
  },
  {
    id: "10",
    path: "res/drawable-xxhdpi/avatar_placeholder.png",
    name: "avatar_placeholder.png",
    dir: "res/drawable-xxhdpi",
    size: 35120,
    type: "image",
    extension: "png",
    isBinary: true,
  },
  {
    id: "11",
    path: "res/values/strings.xml",
    name: "strings.xml",
    dir: "res/values",
    size: 4521,
    type: "xml",
    extension: "xml",
    isBinary: false, // In raw sources/reconstructed
  },
  {
    id: "12",
    path: "res/values/colors.xml",
    name: "colors.xml",
    dir: "res/values",
    size: 1250,
    type: "xml",
    extension: "xml",
    isBinary: false,
  },
  {
    id: "13",
    path: "assets/emoji_map.json",
    name: "emoji_map.json",
    dir: "assets",
    size: 184512,
    type: "asset",
    extension: "json",
    isBinary: false,
  },
  {
    id: "14",
    path: "assets/font/inter_regular.ttf",
    name: "inter_regular.ttf",
    dir: "assets/font",
    size: 124500,
    type: "asset",
    extension: "ttf",
    isBinary: true,
  },
  {
    id: "15",
    path: "lib/arm64-v8a/libnative-core.so",
    name: "libnative-core.so",
    dir: "lib/arm64-v8a",
    size: 2459012,
    type: "other",
    extension: "so",
    isBinary: true,
  },
  {
    id: "16",
    path: "META-INF/MANIFEST.MF",
    name: "MANIFEST.MF",
    dir: "META-INF",
    size: 8540,
    type: "metadata",
    extension: "MF",
    isBinary: false,
  },
  {
    id: "17",
    path: "META-INF/CERT.SF",
    name: "CERT.SF",
    dir: "META-INF",
    size: 8612,
    type: "metadata",
    extension: "SF",
    isBinary: true,
  },
];

export const MOCK_FILE_CONTENTS: Record<string, MockFileContent> = {
  "AndroidManifest.xml": {
    path: "AndroidManifest.xml",
    type: "text",
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.chat.sereneconnect"
    android:versionCode="104"
    android:versionName="1.4.0">

    <uses-sdk
        android:minSdkVersion="24"
        android:targetSdkVersion="34" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.SereneConnect"
        android:name=".SereneApplication">

        <activity
            android:name=".ui.SplashActivity"
            android:exported="true"
            android:theme="@style/Theme.SereneConnect.NoActionBar">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <activity
            android:name=".ui.MainActivity"
            android:exported="false"
            android:windowSoftInputMode="adjustResize" />

        <activity
            android:name=".ui.ChatDetailsActivity"
            android:exported="false"
            android:parentActivityName=".ui.MainActivity" />

        <activity
            android:name=".ui.CameraCaptureActivity"
            android:exported="false"
            android:theme="@style/Theme.SereneConnect.Fullscreen" />

        <service
            android:name=".services.MessagingFirebaseService"
            android:exported="false">
            <intent-filter>
                <action android:name="com.google.firebase.MESSAGING_EVENT" />
            </intent-filter>
        </service>

        <receiver
            android:name=".receivers.NetworkChangeReceiver"
            android:exported="false">
            <intent-filter>
                <action android:name="android.net.conn.CONNECTIVITY_CHANGE" />
            </intent-filter>
        </receiver>

    </application>
</manifest>`,
  },
  "res/layout/activity_main.xml": {
    path: "res/layout/activity_main.xml",
    type: "text",
    content: `<?xml version="1.0" encoding="utf-8"?>
<androidx.constraintlayout.widget.ConstraintLayout xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    xmlns:tools="http://schemas.android.com/tools"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    tools:context=".ui.MainActivity">

    <com.google.android.material.appbar.MaterialToolbar
        android:id="@+id/toolbar"
        android:layout_width="0dp"
        android:layout_height="?attr/actionBarSize"
        android:background="?attr/colorPrimary"
        app:title="@string/app_name"
        app:titleTextColor="@color/white"
        app:layout_constraintTop_toTopOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintEnd_toEndOf="parent" />

    <androidx.recyclerview.widget.RecyclerView
        android:id="@+id/recyclerViewConversions"
        android:layout_width="0dp"
        android:layout_height="0dp"
        tools:listitem="@layout/item_message"
        app:layout_constraintTop_toBottomOf="@id/toolbar"
        app:layout_constraintBottom_toTopOf="@id/bottomNavigation"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintEnd_toEndOf="parent" />

    <com.google.android.material.floatingactionbutton.FloatingActionButton
        android:id="@+id/fabNewChat"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_margin="16dp"
        android:contentDescription="@string/new_chat"
        app:srcCompat="@drawable/ic_send"
        app:layout_constraintBottom_toTopOf="@id/bottomNavigation"
        app:layout_constraintEnd_toEndOf="parent" />

    <com.google.android.material.bottomnavigation.BottomNavigationView
        android:id="@+id/bottomNavigation"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:background="?attr/colorSurface"
        app:menu="@menu/bottom_nav_menu"
        app:layout_constraintBottom_toBottomOf="parent"
        app:layout_constraintStart_toStartOf="parent"
        app:layout_constraintEnd_toEndOf="parent" />

</androidx.constraintlayout.widget.ConstraintLayout>`,
  },
  "res/layout/fragment_chat.xml": {
    path: "res/layout/fragment_chat.xml",
    type: "text",
    content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical">

    <androidx.recyclerview.widget.RecyclerView
        android:id="@+id/chatMessagesRecycler"
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="1"
        android:clipToPadding="false"
        android:padding="8dp" />

    <CardView
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_margin="8dp"
        android:elevation="4dp">

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="horizontal"
            android:padding="4dp">

            <ImageButton
                android:id="@+id/btnAttach"
                android:layout_width="48dp"
                android:layout_height="48dp"
                android:background="?attr/selectableItemBackgroundBorderless"
                android:src="@android:drawable/ic_input_add" />

            <EditText
                android:id="@+id/inputMessage"
                android:layout_width="0dp"
                android:layout_height="wrap_content"
                android:layout_gravity="center_vertical"
                android:layout_weight="1"
                android:hint="Mesajınızı yazın..."
                android:maxLines="4" />

            <ImageButton
                android:id="@+id/btnSend"
                android:layout_width="48dp"
                android:layout_height="48dp"
                android:background="?attr/selectableItemBackgroundBorderless"
                android:src="@drawable/ic_send" />
        </LinearLayout>
    </CardView>
</LinearLayout>`,
  },
  "res/layout/item_message.xml": {
    path: "res/layout/item_message.xml",
    type: "text",
    content: `<?xml version="1.0" encoding="utf-8"?>
<RelativeLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:padding="8dp">

    <ImageView
        android:id="@+id/avatarImage"
        android:layout_width="40dp"
        android:layout_height="40dp"
        android:layout_alignParentStart="true"
        android:src="@drawable/avatar_placeholder" />

    <TextView
        android:id="@+id/textSenderName"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_toEndOf="@id/avatarImage"
        android:layout_marginStart="8dp"
        android:textStyle="bold"
        android:text="Gönderici" />

    <TextView
        android:id="@+id/textMessageContent"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_toEndOf="@id/avatarImage"
        android:layout_below="@id/textSenderName"
        android:layout_marginStart="8dp"
        android:layout_marginTop="2dp"
        android:text="Bu bir örnek sohbet mesajıdır." />

    <TextView
        android:id="@+id/textTime"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_alignParentEnd="true"
        android:textSize="11sp"
        android:text="23:38" />
</RelativeLayout>`,
  },
  "res/values/strings.xml": {
    path: "res/values/strings.xml",
    type: "text",
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">SereneConnect</string>
    <string name="new_chat">Yeni Sohbet Başlat</string>
    <string name="title_activity_chat">Sohbetler</string>
    <string name="camera_permission_needed">Fotoğraf çekebilmek için kamera izni vermeniz gerekmektedir.</string>
    <string name="settings">Ayarlar</string>
    <string name="logout">Çıkış Yap</string>
    <string name="theme_dark">Karanlık Tema</string>
    <string name="theme_light">Aydınlık Tema</string>
    <string name="developer_mode">Geliştirici Seçenekleri</string>
</resources>`,
  },
  "res/values/colors.xml": {
    path: "res/values/colors.xml",
    type: "text",
    content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#1A5F7A</color>
    <color name="colorPrimaryDark">#103C4E</color>
    <color name="colorAccent">#F7C04A</color>
    <color name="white">#FFFFFF</color>
    <color name="gray">#888888</color>
    <color name="dark_slate">#2F3E46</color>
    <color name="light_bg">#F8F9FA</color>
</resources>`,
  },
  "assets/emoji_map.json": {
    path: "assets/emoji_map.json",
    type: "text",
    content: `{
  "smile": "😊",
  "laugh": "😂",
  "wink": "😉",
  "heart_eyes": "😍",
  "cool": "😎",
  "thumbs_up": "👍",
  "rocket": "🚀",
  "clap": "👏",
  "fire": "🔥"
}`,
  },
  "META-INF/MANIFEST.MF": {
    path: "META-INF/MANIFEST.MF",
    type: "text",
    content: `Manifest-Version: 1.0
Built-By: SignApk
Created-By: 11.0.12 (Oracle Corporation)

Name: AndroidManifest.xml
SHA-256-Digest: j9g8F9Hsh7Hsf8F8gH8fH8s7F8s78Hh7s8Ff8Hs8Fh8=

Name: classes.dex
SHA-256-Digest: p8F9h7s8gH7s89F8F8g7g6s5H4g3F2e1d0c9b8a7=

Name: res/layout/activity_main.xml
SHA-256-Digest: m9s8f7g6h5j4k3l2p1o0i9u8y7t6r5e4w3q2a1s0=`,
  },
  "res/drawable-xxhdpi/ic_launcher.png": {
    path: "res/drawable-xxhdpi/ic_launcher.png",
    type: "image",
    content: "launcher",
  },
  "res/drawable-xxhdpi/ic_send.png": {
    path: "res/drawable-xxhdpi/ic_send.png",
    type: "image",
    content: "send",
  },
  "res/drawable-xxhdpi/avatar_placeholder.png": {
    path: "res/drawable-xxhdpi/avatar_placeholder.png",
    type: "image",
    content: "avatar",
  },
};
