import { useEffect, useState } from "react";
import { useSocket } from "@/store/SocketContext";
import { Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

export default function SocketStatus() {
  const { socket } = useSocket();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;

    const onConnect = () => {
      setIsConnected(true);
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    setIsConnected(socket.connected);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket]);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium",
        isConnected ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
      )}
    >
      {isConnected ? (
        <>
          <Wifi size={12} />
          <span>Kết nối</span>
        </>
      ) : (
        <>
          <WifiOff size={12} />
          <span>Mất kết nối</span>
        </>
      )}
    </div>
  );
}
