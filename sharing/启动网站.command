#!/bin/bash
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "未检测到 Node.js。"
  echo "请先访问 https://nodejs.org/ 安装 LTS 版本，然后重新双击此文件。"
  read -r -p "按回车键关闭窗口……"
  exit 1
fi

node server.mjs
status=$?
if [ $status -ne 0 ]; then
  read -r -p "启动失败，按回车键关闭窗口……"
fi
