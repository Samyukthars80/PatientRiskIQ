import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle, Clock, Check, RefreshCw } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/notifications');
      const data = await res.json();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/notifications/${id}/read`, {
        method: 'PUT'
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/notifications/read-all', {
        method: 'PUT'
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Bell size={22} className="text-emerald-600" /> Clinic Notifications Center
          </h2>
          <p className="text-xs text-slate-400 font-semibold mt-1">Hospital admissions log, care gaps warnings, and schedule alerts feed.</p>
        </div>
        {notifications.some(n => n.is_read === 0) && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-2xl transition"
          >
            <Check size={14} /> Mark All as Read
          </button>
        )}
      </div>

      <div className="bg-white border border-emerald-100 rounded-3xl p-6 shadow-sm">
        {loading ? (
          <div className="text-center py-10">
            <RefreshCw size={24} className="animate-spin text-emerald-600 mx-auto" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12 text-slate-400 font-medium">
            Notification inbox is empty.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map(notif => (
              <div key={notif.notification_id} className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition ${
                notif.is_read === 0
                  ? 'bg-emerald-50/20 border-emerald-100/50'
                  : 'bg-white border-slate-100 text-slate-400'
              }`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${notif.is_read === 0 ? 'bg-emerald-500' : 'bg-transparent'}`} />
                    <h4 className={`font-bold text-xs ${notif.is_read === 0 ? 'text-slate-800' : 'text-slate-500'}`}>
                      {notif.title}
                    </h4>
                    <span className="text-[9px] font-black uppercase bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                      {notif.type}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600 pl-4">{notif.message}</p>
                  <p className="text-[9px] text-slate-400 pl-4 font-bold flex items-center gap-1">
                    <Clock size={10} /> {notif.timestamp}
                  </p>
                </div>

                {notif.is_read === 0 && (
                  <button
                    onClick={() => handleMarkRead(notif.notification_id)}
                    className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-xl transition"
                    title="Mark Read"
                  >
                    <CheckCircle size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
