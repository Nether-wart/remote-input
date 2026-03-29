import { useState, useEffect, useRef } from 'react'
import './App.css'

const MAX_RECONNECT_ATTEMPTS = 5;
const WS_PORT = 3100; // 固定端口

export default function App() {
  const [text, setText] = useState('');
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const textareaRef = useRef(null);
  const mountedRef = useRef(true);

  // 连接WebSocket (使用当前页面主机名和固定端口)
  const connectWebSocket = () => {
    if (!mountedRef.current) return;


    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) return;
        setConnected(true);
        console.log('WebSocket连接成功');
        // 连接成功后尝试聚焦输入框
        if (textareaRef.current)
          textareaRef.current.focus();
      };

      ws.onclose = (event) => {
        if (!mountedRef.current) return;
        setConnected(false);
      };

      ws.onerror = (err) => {
        console.error('WebSocket错误', err);
        // 错误会触发onclose，无需额外处理
      };
    } catch (e) {
      console.error('连接失败', e);
      if (wsRef.current) {
        wsRef.current.onclose(new CloseEvent('error'));
      }
    }
  };

  // 手动重连
  const handleManualReconnect = () => {
    connectWebSocket();
  };

  // 发送文本
  const sendText = () => {
    if (!connected || !wsRef.current || text.trim() === '') return;
    wsRef.current.send(text);
    setText('');
    // 发送后重新聚焦输入框，防止输入法收起
    setTimeout(() => {
      if (textareaRef.current)
        textareaRef.current.focus();
    }, 0);
  };

  // 初始连接
  useEffect(() => {
    mountedRef.current = true;
    connectWebSocket();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // 根据连接状态确定状态样式和文本
  const getStatusInfo = () => {
    if (connected) return { text: '✅ 已连接', className: 'connected' };
    return { text: '❌ 未连接', className: 'disconnected' };
  };

  const status = getStatusInfo();

  return (
    <div className="container">
      <h2>远程输入到电脑</h2>

      {/* 顶部栏：发送按钮 + 状态 + 重连按钮 */}
      <div className="top-bar">
        <button onClick={sendText} disabled={!connected || !text.trim()}>
          发送
        </button>
        <div className={`status ${status.className}`}>
          {status.text}
        </div>
        <button className="reconnect-btn" onClick={handleManualReconnect} disabled={connected}>
          重连
        </button>
      </div>

      {/* 输入区域 */}
      <div className="input-area">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="点击此处，输入文字..."
          autoFocus
        />
      </div>
    </div>
  );
}