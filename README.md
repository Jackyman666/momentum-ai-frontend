This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## S3 Attachment Upload Flow

Attachment 上传流程：前端把文件发到 Next.js Route（`/api/attachments/upload`），再由 Route 使用 AWS SDK 上传到 S3。

这次改动仅作用于 attachment 上传，不影响现有 goal JSON 上传逻辑。

### Required env

- `AWS_REGION`
- `AWS_S3_BUCKET`
- `AWS_ACCESS_KEY_ID`（或使用宿主环境 IAM 角色）
- `AWS_SECRET_ACCESS_KEY`（或使用宿主环境 IAM 角色）

### Optional env

- `AWS_SESSION_TOKEN`
- `S3_ATTACHMENT_KEY_PREFIX`（默认 `attachments`）
- `NEXT_PUBLIC_ATTACHMENT_UPLOAD_ROUTE`（默认 `/api/attachments/upload`）
