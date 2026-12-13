# SkiVision AI V3 (浏览器演示版)

## 功能
- 本地上传并播放双板滑雪视频
- 使用 Google MediaPipe Pose 在浏览器中检测人体关键点，叠加骨骼线
- 统计躯干相对画面竖直方向的侧倾、膝关节角度、左右膝角度差，给出初步观察建议
- 不需要后端，视频不会上传服务器

## 本地启动
1. 解压 ZIP。
2. 在目录内运行 `python3 -m http.server 8000`。
3. 浏览器打开 `http://localhost:8000`。
4. 选择视频并点击“开始姿态分析”。

## 公开部署
可把 `index.html`、`style.css`、`app.js` 放到 GitHub Pages、Netlify 或 Cloudflare Pages 的静态站点根目录。请使用 HTTPS。

## 注意
首次加载需要联网访问 jsDelivr CDN 的 MediaPipe 脚本和模型。部分网络环境可能无法访问该 CDN。此版是可运行的 V3 原型，并非经过滑雪专业验证的 AI 教练模型。2D 关键点容易受相机角度、遮挡、衣物影响。
