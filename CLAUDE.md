# natsukashi — 開発メモ (CLAUDE.md)

家族の記録を子どもたちに残すための、日本語ファーストのメモアプリ。
家系図(全体図)を表示し、各人物に「その人について」「思い出」「家族のつながり」「子どもへ伝えたいこと」などの話を書き残せる。

## 技術構成

- React 19 + Vite 7（`@vitejs/plugin-react`）
- 単一ページアプリ（SPA）、バックエンドなし
- データは **ブラウザの localStorage のみ** に保存（ログイン・DB・API なし）
- 主要ストレージキー: `natsukashi-simple-tree-v5`（本番） / `natsukashi-simple-tree-preview-v1`（プレビュー）

## ファイル構成

- `src/main.jsx` — エントリポイント（10行）
- `src/App.jsx` — **ほぼ全ロジックがここに集約**（約2,300行）
- `src/styles.css` — 全スタイル（約1,500行）。色は `:root` のCSS変数で管理（和紙風の暖色系）
- `index.html` — ルートHTML
- `dist/` — ビルド成果物（※現状 git 管理下に入っている。本来は不要）

## src/App.jsx の構造（読むときの地図）

1. **定数定義**（1–50行付近）: `branchOptions`(続柄の系統), `positionOptions`(世代の位置), `storyTypeOptions`, `defaultStorySections`, `genealogyLayout`(レイアウト寸法)
2. **サンプル/初期データ**: `samplePeople`, `starterPeople`(初回は「私」1人だけ)
3. **データ正規化・読込**: `normalizePeople`, `loadPeople`, `ensureStarterPerson` ほか（古い形式からの後方互換あり）
4. **`App` コンポーネント**（329行付近〜）: 状態管理（`people`, `selectedPersonId`, オンボーディング等）と各 handler
5. **家系図レイアウトエンジン**（`SimpleTree` 〜 `collectGenealogyLines` 付近）: 人物配置・重なり回避・接続線の計算。**ここが最も複雑**。`buildGenealogyRoots` → `layoutGenealogyForest` → `layoutGenealogyBranch` の流れ
6. **オンボーディング**: `OnboardingPanel`, `createOnboardingPeople`（配偶者→両親→子どもの3ステップ）
7. **人物データ整理**: `buildSimpleTree`（people配列から父/母/私/きょうだい/配偶者/子/孫などに振り分け）
8. **表示コンポーネント**: `PersonList`, `PersonBox`, `MeCard`
9. **詳細パネルと編集フォーム**: `PersonDetailPanel`, `StorySectionList/Card`, `PersonEditForm`, `AddPersonDialog`, `AddStoryForm`
10. **接続フィールド計算**: `buildConnectionFields` ほか（追加した人を誰にどうつなぐか）

## 人物データモデル（people 配列の1要素）

```js
{
  id, name,            // name = カード上の大きな表示（例:「父」「私」）
  realName,            // 実名（任意、カード下段に表示）
  relation,            // 続柄・呼び方
  birthYear, birthplace,
  branch,              // 系統: 私 / 父方 / 母方 / 配偶者側 / 友人・知人 / その他
  position,            // 世代位置: 親世代 / 私 / きょうだい / 配偶者 / 子ども / 孫 など
  parentId,            // 親の人物id（"parents" は父母ペアの仮想ノード）
  spouseOfId,          // 配偶者として紐づく相手のid
  parentOfId,          // この人を「親」として上に足した対象のid
  note,                // ひとことメモ
  stories: [ { id, type, title, time, text, hidden } ]  // 話。hidden=true で標準項目を非表示化
}
```

## 開発上の注意

- データはローカルブラウザのみ。**保存形式（特に上記モデルや storage キー）を変える時は、既存ユーザーのデータ移行を必ず考える**。`normalizePeople` に後方互換ロジックがある。
- レイアウトエンジンは座標計算が密。変更時は実画面で家系図の見た目を必ず確認する。
- フォーム類には `data-testid` が付いている（将来のテスト用と思われる）。
- `?preview=first` でアクセスすると、本番データに触れずオンボーディングを試せるプレビューモードになる。

## コマンド

```bash
npm run dev      # 開発サーバ（localhost:5173）
npm run build    # 本番ビルド（dist/ に出力）
npm run preview  # ビルド結果をプレビュー
```

## まだ無いもの（今後の候補）

- データのエクスポート/インポート（バックアップ）※ localStorage のみなので消失リスクあり
- ESLint / テスト
- コンポーネントのファイル分割（現状すべて App.jsx）
- 写真・音声（README の MVP 方針では対象外）
