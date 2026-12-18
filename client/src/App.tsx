import { useState } from 'react';
import { ArrowLeft, FileArrowDown } from '@phosphor-icons/react';
import { BrandLogo } from './components/BrandLogo';
import { AnimatedBackground } from './components/AnimatedBackground';
import TaskList from './components/TaskList';
import UploadPanel from './components/UploadPanel';
import ExpenseList from './components/ExpenseList';
import SummaryPanel from './components/SummaryPanel';
import SyncButton from './components/SyncButton';
import SyncModal from './components/SyncModal';
import ImportModal from './components/ImportModal';
import { useTasks } from './hooks/useExpenses';
import { canUseShareAPI } from './utils/noteContent';

export default function App() {
  const [showImportModal, setShowImportModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);

  const {
    taskSummaries,
    activeTask,
    activeTaskId,
    createTask,
    renameTask,
    deleteTask,
    selectTask,
    backToList,
    expenses,
    currencies,
    personCount,
    people,
    ocrLoading,
    ocrMessage,
    syncLoading,
    syncMessage,
    summary,
    setPersonCount,
    setPersonName,
    uploadImages,
    addExpense,
    updateExpense,
    deleteExpense,
    syncToNotes,
    importFromNotes,
    noteFolders,
    fetchNoteFolders,
    foldersLoading,
    foldersError,
  } = useTasks();

  // ===== Task List View =====
  if (!activeTaskId || !activeTask) {
    return (
      <TaskList
        tasks={taskSummaries}
        onSelect={selectTask}
        onCreate={createTask}
        onRename={renameTask}
        onDelete={deleteTask}
      />
    );
  }

  // ===== Task Detail View =====
  return (
    <div className="min-h-screen bg-bg relative">
      <AnimatedBackground />

      {/* Header */}
      <header className="sticky top-0 z-20 glass">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={backToList}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-inkSoft hover:bg-surface hover:text-ink transition-colors"
              title="返回旅程列表"
            >
              <ArrowLeft size={20} weight="duotone" />
            </button>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center glow-shadow bg-[#F3F4F6] border border-[#E5E7EB]">
              <BrandLogo size={24} />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-ink">{activeTask.name}</h1>
              <p className="text-xs text-inkSoft mt-0.5">截图识别 · 汇率换算 · 备忘录同步</p>
            </div>
          </div>

          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg btn-secondary text-sm font-medium"
          >
            <FileArrowDown size={16} weight="duotone" />
            从备忘录导入
          </button>
        </div>
      </header>

      {/* Hero section — clean text header */}
      <section className="animate-fade-in relative z-10">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <h2 className="font-serif text-3xl font-bold text-ink leading-tight">
            记录每一笔旅途花费
            <span className="block gradient-text-blue text-lg font-normal mt-1">让回忆有迹可循</span>
          </h2>
          <p className="text-sm text-inkSoft mt-3 max-w-md">
            上传截图自动识别金额，实时汇率换算，一键同步到 Mac 备忘录
          </p>
        </div>
      </section>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-6 py-8 relative z-10" style={{ position: 'relative' }}>
        <div className="grid lg:grid-cols-[1fr_380px] gap-8">
          {/* Left column */}
          <div className="space-y-6">
            {/* Upload section */}
            <section className="animate-slide-up">
              <UploadPanel onUpload={uploadImages} loading={ocrLoading} />
              {ocrMessage && (
                <div
                  className={`mt-3 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 ${
                    ocrMessage.type === 'success'
                      ? 'bg-[#F0FDF4] text-accentDark border border-accent/20'
                      : ocrMessage.type === 'error'
                      ? 'bg-danger/10 text-danger border border-danger/20'
                      : 'bg-accent/10 text-accentDark border border-accent/20'
                  }`}
                >
                  {ocrMessage.text}
                </div>
              )}
            </section>

            {/* Expense list section */}
            <section className="animate-slide-up" style={{ animationDelay: '0.05s' }}>
              <div className="flex items-baseline gap-2 mb-4">
                <h2 className="font-serif text-lg font-semibold text-ink">花费明细</h2>
                {expenses.length > 0 && (
                  <span className="text-sm text-inkSoft">（共 {expenses.length} 项）</span>
                )}
                <div className="flex-1 h-px section-divider" />
              </div>
              <ExpenseList
                expenses={expenses}
                currencies={currencies}
                people={people}
                onUpdate={updateExpense}
                onDelete={deleteExpense}
                onAdd={addExpense}
              />
            </section>

            {/* Sync section */}
            <section className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <SyncButton
                onClick={() => {
                  // 手机端：直接调用 navigator.share（跳过文件夹选择）
                  // 桌面端：打开文件夹选择弹窗
                  if (canUseShareAPI()) {
                    syncToNotes();
                  } else {
                    setShowSyncModal(true);
                  }
                }}
                loading={syncLoading}
                disabled={expenses.length === 0}
                message={syncMessage}
              />
            </section>
          </div>

          {/* Right column - sticky summary */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <SummaryPanel summary={summary} onPersonCountChange={setPersonCount} people={people} onPersonNameChange={setPersonName} />
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 pt-6 border-t border-[#E5E7EB] text-center">
          <p className="text-xs text-inkSoft/50">数据保存在本地浏览器，安全可靠</p>
        </footer>
      </main>

      {/* Sync Modal */}
      {showSyncModal && (
        <SyncModal
          onClose={() => setShowSyncModal(false)}
          onSync={(folderName) => syncToNotes(folderName)}
          folders={noteFolders}
          foldersLoading={foldersLoading}
          foldersError={foldersError}
          onRetryFetch={fetchNoteFolders}
          syncLoading={syncLoading}
          syncMessage={syncMessage}
        />
      )}

      {/* Import Modal */}
      {showImportModal && (
        <ImportModal
          onClose={() => setShowImportModal(false)}
          onImport={(newExpenses) => {
            importFromNotes(newExpenses);
            setShowImportModal(false);
          }}
        />
      )}
    </div>
  );
}
