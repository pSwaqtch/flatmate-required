# Media Upload API

Upload images through your backend only. Do not expose the token in browser code.

## Upload

`POST https://media.flatmate-required.com/api/upload`

Headers:

```http
Content-Type: application/json
X-Upload-Token: YOUR_MEDIA_UPLOAD_TOKEN
```

Body:

```json
{
  "image": "data:image/webp;base64,..."
}
```

Supported types: PNG, JPEG, WebP. Max size: 5 MB.

## Response

```json
{
  "success": true,
  "url": "/uploads/file.webp"
}
```

Public file URL:

```text
https://media.flatmate-required.com/uploads/file.webp
```
