#!/usr/bin/env python3
import json
import keyboard
import asyncio
import argparse
import ctypes
from ctypes import wintypes
import socket
import time
import sys
import os
from aiohttp import web, WSMsgType

# -------------------- WebSocket 处理 --------------------
async def websocket_handler(request):
    ws = web.WebSocketResponse()
    await ws.prepare(request)
    client_ip = request.remote
    print(f"[连接] 客户端 {client_ip} 已连接")

    try:
        async for msg in ws:
            if msg.type == WSMsgType.TEXT:
                pack = json.loads(msg.data)
                if pack["type"]=="text":
                    text = pack["text"]
                    print(f"[收到] {text}")
                    keyboard.write(text)
                else:
                    print("[收到] 退格")
                    keyboard.send("backspace")
                await ws.send_str("OK")
            elif msg.type == WSMsgType.ERROR:
                print(f"[错误] {ws.exception()}")
    finally:
        print(f"[断开] 客户端 {client_ip} 连接断开")
    return ws

# -------------------- 根路径处理 --------------------
async def index_handler(request):
    """返回 static/index.html"""
    static_dir = request.app['static_dir']
    index_path = os.path.join(static_dir, 'index.html')
    if os.path.exists(index_path):
        return web.FileResponse(index_path)
    else:
        return web.Response(status=404, text="index.html not found. Please create it in the static directory.")

# -------------------- 获取本机IP --------------------
def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return '127.0.0.1'

# -------------------- 主程序 --------------------
async def init_app(host, port):
    static_dir = os.path.join(os.path.dirname(__file__), 'static')
    if not os.path.exists(static_dir):
        os.makedirs(static_dir)
        print(f"[提示] 静态目录不存在，已自动创建: {static_dir}")
        print(f"请将 index.html 放入该目录")

    app = web.Application()
    # 存储静态目录路径供其他处理器使用
    app['static_dir'] = static_dir

    # 根路径路由：返回 index.html
    app.router.add_get('/', index_handler)

    # WebSocket路由
    app.router.add_get('/ws', websocket_handler)

    # 静态文件服务（处理除根路径外的其他路径）

    app.router.add_static('/', path=static_dir, name='static', show_index=False)

    return app

def main():
    parser = argparse.ArgumentParser(description="远程输入后端")
    parser.add_argument('--host', type=str, default='0.0.0.0',
                        help='绑定地址，默认0.0.0.0')
    parser.add_argument('--port', type=int, default=3100,
                        help='绑定端口，默认3100')
    args = parser.parse_args()

    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    app = loop.run_until_complete(init_app(args.host, args.port))
    local_ip = get_local_ip()
    print(f"\n=== 远程输入已启动 ===")
    print(f"绑定地址: {args.host}:{args.port}")
    print(f"局域网访问: http://{local_ip}:{args.port}")

    try:
        web.run_app(app, host=args.host, port=args.port)
    except KeyboardInterrupt:
        print("\n[退出] 用户中断")
        sys.exit(0)

if __name__ == "__main__":
    main()