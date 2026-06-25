import {useEffect, useRef, useState} from 'react'
import './App.css'


export default function App() {
  const [connected, setConnected] = useState(false);
  const compositionRef = useRef(false);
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

      ws.onclose = () => {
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
        wsRef.current.onclose();
      }
    }
  };

  // 手动重连
  const handleManualReconnect = () => {
    connectWebSocket();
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
    if (connected) return {text: '✅已连接', className: 'connected'};
    return {text: '❌未连接', className: 'disconnected'};
  };

  const status = getStatusInfo();

  const sendText = () => {
    if (!connected || !wsRef.current) return;
    wsRef.current.send(JSON.stringify({
      type: 'text',
      text: textareaRef.current.value,
    }));
    textareaRef.current.value = '';
    // 发送后重新聚焦输入框，防止输入法收起
    setTimeout(() => {
      if (textareaRef.current)
        textareaRef.current.focus();
    }, 0);
  }

  return (
    <div className="container">
      <h2>远程输入</h2>

      {/* 顶部栏：状态 + 重连按钮 */}
      <div className="top-bar">
        <div className={`status ${status.className}`}>
          {status.text}
        </div>
        <button className="reconnect-btn" onClick={handleManualReconnect} disabled={connected}>
          重连
        </button>
      </div>

      {/* 输入区域 */}
      <div className="input-area">
        <input
          type={'text'}
          ref={textareaRef}
          value={""}
          onCompositionStart={() => compositionRef.current = true}
          onCompositionEnd={() => {
            compositionRef.current = false
            sendText()
          }}
          onInput={() => {
            if (!compositionRef.current) {
              sendText()
            }
          }}
          onKeyDown={(event) => {
            console.log("keyDown", event)
            event.preventDefault();
            if (event.keyCode===8) {
              wsRef.current.send(JSON.stringify({
                type: 'delete'
              }))
            }
          }}>
        </input>
      </div>
    </div>
  );
}