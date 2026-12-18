import { useState } from 'react';
import { Plus, PencilSimple, X, Receipt, Users, AirplaneTilt } from '@phosphor-icons/react';
import { BrandLogo } from './BrandLogo';
import { AnimatedBackground } from './AnimatedBackground';
import { formatCNY } from '../utils/format';

interface TaskSummary {
  id: string;
  name: string;
  expenseCount: number;
  totalCNY: number;
  personCount: number;
  createdAt: number;
  updatedAt: number;
}

interface TaskListProps {
  tasks: TaskSummary[];
  onSelect: (taskId: string) => void;
  onCreate: (name: string) => void;
  onRename: (taskId: string, name: string) => void;
  onDelete: (taskId: string) => void;
}

export default function TaskList({ tasks, onSelect, onCreate, onRename, onDelete }: TaskListProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleCreate = () => {
    const name = newTaskName.trim() || '新的旅行';
    onCreate(name);
    setNewTaskName('');
    setShowCreate(false);
  };

  const handleRename = (taskId: string) => {
    onRename(taskId, editingName.trim() || '未命名旅行');
    setEditingId(null);
    setEditingName('');
  };

  const startRename = (task: TaskSummary) => {
    setEditingId(task.id);
    setEditingName(task.name);
  };

  return (
    <div className="min-h-screen bg-bg relative">
      <AnimatedBackground />

      {/* Header */}
      <header className="sticky top-0 z-20 glass">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center glow-shadow bg-[#F3F4F6] border border-[#E5E7EB]">
              <BrandLogo size={24} />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-ink">我的旅行</h1>
              <p className="text-xs text-inkSoft mt-0.5">选择一段旅程，开始记录花费</p>
            </div>
          </div>

          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg btn-primary text-sm font-medium"
          >
            <Plus size={16} weight="bold" />
            新建旅程
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-6 py-8 relative z-10">
        {tasks.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-24">
            <div className="w-20 h-20 rounded-2xl glass-card flex items-center justify-center mb-6">
              <AirplaneTilt size={40} weight="duotone" className="text-inkSoft" />
            </div>
            <p className="font-serif text-lg text-ink mb-2">还没有旅程记录</p>
            <p className="text-sm text-inkSoft mb-6">创建一个新的旅程，开始记录每一笔花费</p>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg btn-primary text-sm font-medium"
            >
              <Plus size={16} weight="bold" />
              创建旅程
            </button>
          </div>
        ) : (
          /* Task cards grid */
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tasks.map((task, index) => (
              <div
                key={task.id}
                className="group relative rounded-2xl overflow-hidden soft-shadow-md hover-lift cursor-pointer animate-slide-up glass-card"
                style={{ animationDelay: `${index * 0.06}s` }}
                onClick={() => editingId !== task.id && onSelect(task.id)}
              >
                {/* Background image */}
                <div className="absolute inset-0">
                  <img
                    src="/images/travel-card-bg.png?v=2"
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/80 to-transparent" />
                </div>

                {/* Content */}
                <div className="relative p-5 min-h-[200px] flex flex-col justify-between text-ink">
                  {/* Top: name + actions */}
                  <div className="flex items-start justify-between">
                    {editingId === task.id ? (
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onBlur={() => handleRename(task.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRename(task.id);
                          if (e.key === 'Escape') { setEditingId(null); setEditingName(''); }
                        }}
                        autoFocus
                        className="flex-1 bg-[#F3F4F6] backdrop-blur-sm border border-[#1F2937]/30 rounded px-2 py-1 text-ink font-serif text-lg font-bold outline-none"
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <h3 className="font-serif text-lg font-bold">{task.name}</h3>
                    )}

                    {/* Action buttons (hover) */}
                    {editingId !== task.id && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => { e.stopPropagation(); startRename(task); }}
                          className="w-7 h-7 rounded-lg bg-[#F3F4F6] hover:bg-black/10 flex items-center justify-center transition-colors"
                          title="重命名"
                        >
                          <PencilSimple size={14} weight="duotone" className="text-ink" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`确定删除「${task.name}」吗？`)) onDelete(task.id);
                          }}
                          className="w-7 h-7 rounded-lg bg-[#F3F4F6] hover:bg-danger/10 flex items-center justify-center transition-colors"
                          title="删除"
                        >
                          <X size={14} weight="bold" className="text-ink" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bottom: stats */}
                  <div className="mt-4">
                    <p className="font-serif text-2xl font-bold gradient-text-amber">
                      {task.totalCNY > 0 ? formatCNY(task.totalCNY) : '¥0.00'}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-inkSoft">
                      <span className="flex items-center gap-1">
                      <Receipt size={12} weight="duotone" />
                        {task.expenseCount} 笔
                      </span>
                      <span className="flex items-center gap-1">
                      <Users size={12} weight="duotone" />
                        {task.personCount} 人
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Create card */}
            <button
              onClick={() => setShowCreate(true)}
              className="rounded-2xl border-2 border-dashed border-[#E5E7EB] hover:border-[#9CA3AF] hover:bg-[#F3F4F6] transition-all min-h-[200px] flex flex-col items-center justify-center gap-2 text-inkSoft hover:text-ink"
            >
              <Plus size={32} weight="duotone" />
              <span className="text-sm font-medium">新建旅程</span>
            </button>
          </div>
        )}
      </main>

      {/* Create task modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="glass-card rounded-2xl soft-shadow-lg max-w-sm w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-serif text-lg font-bold text-ink mb-4">新建旅程</h2>
            <input
              type="text"
              value={newTaskName}
              onChange={(e) => setNewTaskName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
                if (e.key === 'Escape') setShowCreate(false);
              }}
              placeholder="给这次旅行起个名字，如「日本关西之旅」"
              autoFocus
              className="w-full px-4 py-3 rounded-lg bg-white border border-[#E5E7EB] focus:border-[#1F2937] focus:outline-none text-sm text-ink transition-colors"
            />
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowCreate(false)}
                className="flex-1 py-2.5 rounded-lg btn-secondary text-inkSoft text-sm font-medium"
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 py-2.5 rounded-lg btn-primary text-sm font-medium"
              >
                创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
