'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useProfile } from '@/context/ProfileContext';
import { useLanguage } from '@/context/LanguageContext';
import { TableSkeleton, CardSkeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

import EmployeeControls from './components/EmployeeControls';
import EmployeeAdvancedFilters from './components/EmployeeAdvancedFilters';
import EmployeeCardsGrid from './components/EmployeeCardsGrid';
import CellsTab from './components/CellsTab';
import EmployeeFormModal from './components/EmployeeFormModal';
import EmployeeProfileModal from './components/EmployeeProfileModal';
import CellFormModal from './components/CellFormModal';
import BulkEmployeeImportModal from './components/BulkEmployeeImportModal';
import BulkCellImportModal from './components/BulkCellImportModal';
import EmployeeDirectoryPreviewModal from './components/EmployeeDirectoryPreviewModal';
import BulkActionToolbar from './components/BulkActionToolbar';

import { useEmployeePageData, STRICT_DESIGNATIONS } from './hooks/useEmployeePageData';
import { getDesignationDetails } from '@/constants/designations';

function EmployeesPageContent() {
  const searchParams = useSearchParams();
  const initialCellId = searchParams.get('cellId');
  const { currentUser } = useProfile();
  const { lang, formatNumber } = useLanguage();
  const isEn = lang === 'en';

  const {
    activeTab,
    setActiveTab,
    cells,
    orderedCells,
    loading,
    searchQuery,
    setSearchQuery,
    cellFilter,
    setCellFilter,
    selectedCellIds,
    toggleCellSelection,
    selectAllCellsForPrint,
    clearMultiCellSelection,
    canMultiSelectCells,
    showAdvancedFilters,
    setShowAdvancedFilters,
    filterDesignation,
    setFilterDesignation,
    filterPhoneStatus,
    setFilterPhoneStatus,
    filterBankIdStatus,
    setFilterBankIdStatus,
    filterFileNoStatus,
    setFilterFileNoStatus,
    isBulkCellModalOpen,
    setIsBulkCellModalOpen,
    bulkCellText,
    setBulkCellText,
    bulkCellError,
    bulkCellImporting,
    generating,
    isPreviewOpen,
    setIsPreviewOpen,
    iframeUrl,
    isEmpModalOpen,
    setIsEmpModalOpen,
    isCellModalOpen,
    setIsCellModalOpen,
    editingEmp,
    setEditingEmp,
    editingCell,
    setEditingCell,
    profileEmp,
    setProfileEmp,
    selectedEmps,
    setSelectedEmps,
    empForm,
    setEmpForm,
    cellForm,
    setCellForm,
    errorMessage,
    setErrorMessage,
    isBulkEmpModalOpen,
    setIsBulkEmpModalOpen,
    bulkEmpText,
    setBulkEmpText,
    bulkEmpCellId,
    setBulkEmpCellId,
    bulkImporting,
    bulkError,
    isImageImportLoading,
    isAdminOrAdminCell,
    allowedCellIds,
    ownCellId,
    formSelectableCells,
    filteredEmployees,
    sortedFilteredExecutives,
    loadData,
    handleDirectPrint,
    handlePrintPreview,
    handleEmpSubmit,
    handleCellSubmit,
    deleteEmployee,
    confirmDeleteEmp,
    empToDelete,
    setEmpToDelete,
    deleteCell,
    confirmDeleteCell,
    cellToDelete,
    setCellToDelete,
    handleBulkEmpSubmit,
    handleBulkCellSubmit,
    handleTextareaPaste,
    startEditEmp,
    startEditCell,
    exportEmployeesToCSV,
    exportCellsToCSV,
    handleBulkDelete,
    confirmBulkDelete,
    isBulkDeleteConfirmOpen,
    setIsBulkDeleteConfirmOpen
  } = useEmployeePageData(currentUser, initialCellId);

  const isNonAdmin = currentUser?.role !== 'ADMIN';

  const isSelfEditingOnly = !!(
    isNonAdmin &&
    editingEmp?.bankId &&
    currentUser?.username &&
    editingEmp.bankId.trim() === currentUser.username.trim() &&
    !allowedCellIds.includes(editingEmp.cellId)
  );

  const canCreateEmployee =
    currentUser?.role === 'ADMIN' || allowedCellIds.length > 0 || Boolean(ownCellId);
  const canBulkImport = isAdminOrAdminCell || currentUser?.role === 'USER';

  const resolveDefaultNewEmpCellId = () => {
    if (isNonAdmin) {
      if (ownCellId && formSelectableCells.some(c => c.id === ownCellId)) {
        return ownCellId.toString();
      }
      return formSelectableCells[0]?.id.toString() || ownCellId?.toString() || '';
    }
    if (selectedCellIds.length > 0 && formSelectableCells.some(c => c.id === selectedCellIds[0])) {
      return selectedCellIds[0].toString();
    }
    if (
      cellFilter !== 'select' &&
      cellFilter !== 'all' &&
      cellFilter !== 'executives' &&
      cellFilter !== 'multi' &&
      formSelectableCells.some(c => c.id.toString() === cellFilter)
    ) {
      return cellFilter;
    }
    return formSelectableCells[0]?.id.toString() || '';
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <CardSkeleton count={3} />
        <TableSkeleton rows={6} columns={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Header & Controls */}
      <EmployeeControls
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isAdminOrAdminCell={isAdminOrAdminCell}
        canMultiSelectCells={canMultiSelectCells}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        cellFilter={cellFilter}
        setCellFilter={setCellFilter}
        selectedCellIds={selectedCellIds}
        toggleCellSelection={toggleCellSelection}
        selectAllCellsForPrint={selectAllCellsForPrint}
        clearMultiCellSelection={clearMultiCellSelection}
        cells={cells}
        showAdvancedFilters={showAdvancedFilters}
        setShowAdvancedFilters={setShowAdvancedFilters}
        filterDesignation={filterDesignation}
        filterPhoneStatus={filterPhoneStatus}
        filterBankIdStatus={filterBankIdStatus}
        filterFileNoStatus={filterFileNoStatus}
        generating={generating}
        exportEmployeesToCSV={exportEmployeesToCSV}
        handlePrintPreview={handlePrintPreview}
        handleDirectPrint={handleDirectPrint}
        onOpenBulkEmpModal={() => {
          setBulkEmpText('');
          setIsBulkEmpModalOpen(true);
        }}
        onOpenNewEmpModal={() => {
          setEditingEmp(null);
          const defaultDesig = getDesignationDetails(STRICT_DESIGNATIONS[0]);
          setEmpForm({
            name: '',
            nameEn: '',
            designation: STRICT_DESIGNATIONS[0],
            designationEn: defaultDesig.en,
            designationShort: defaultDesig.short,
            bankId: '',
            fileNo: '',
            fileNoBn: '',
            mobile: '',
            cellId: resolveDefaultNewEmpCellId()
          });
          setErrorMessage('');
          setIsEmpModalOpen(true);
        }}
        canCreateEmployee={canCreateEmployee}
        canBulkImport={canBulkImport}
      />

      {/* 2. Advanced Filters */}
      {activeTab === 'employees' && (
        <EmployeeAdvancedFilters
          show={showAdvancedFilters}
          filterDesignation={filterDesignation}
          setFilterDesignation={setFilterDesignation}
          filterPhoneStatus={filterPhoneStatus}
          setFilterPhoneStatus={setFilterPhoneStatus}
          filterBankIdStatus={filterBankIdStatus}
          setFilterBankIdStatus={setFilterBankIdStatus}
          filterFileNoStatus={filterFileNoStatus}
          setFilterFileNoStatus={setFilterFileNoStatus}
        />
      )}

      {/* 3. Tab Contents */}
      {activeTab === 'employees' ? (
        <EmployeeCardsGrid
          currentUser={currentUser}
          isAdminOrAdminCell={isAdminOrAdminCell}
          cellFilter={cellFilter}
          cells={orderedCells}
          filteredEmployees={filteredEmployees}
          sortedFilteredExecutives={sortedFilteredExecutives}
          allowedCellIds={allowedCellIds}
          selectedEmps={selectedEmps}
          setSelectedEmps={setSelectedEmps}
          onProfileClick={(emp) => setProfileEmp(emp)}
          onEditEmp={startEditEmp}
          onDeleteEmp={deleteEmployee}
          onReload={loadData}
          isEn={isEn}
        />
      ) : (
        <CellsTab
          cells={cells}
          currentUser={currentUser}
          exportCellsToCSV={exportCellsToCSV}
          onOpenBulkCellModal={() => {
            setBulkCellText('');
            setIsBulkCellModalOpen(true);
          }}
          onOpenNewCellModal={() => {
            setEditingCell(null);
            setCellForm({ name: '', description: '' });
            setErrorMessage('');
            setIsCellModalOpen(true);
          }}
          onStartEditCell={startEditCell}
          onDeleteCell={deleteCell}
          onViewCellEmployees={(cellId) => {
            setActiveTab('employees');
            setCellFilter(cellId.toString());
          }}
        />
      )}

      {/* 4. Modals */}
      <EmployeeFormModal
        isOpen={isEmpModalOpen}
        editingEmp={editingEmp}
        empForm={empForm}
        setEmpForm={setEmpForm}
        formSelectableCells={formSelectableCells}
        isSelfEditingOnly={isSelfEditingOnly}
        isCellLocked={isNonAdmin}
        errorMessage={errorMessage}
        onClose={() => setIsEmpModalOpen(false)}
        onSubmit={handleEmpSubmit}
      />

      <EmployeeProfileModal
        employee={profileEmp}
        onClose={() => setProfileEmp(null)}
        onEdit={(emp) => {
          setProfileEmp(null);
          startEditEmp(emp);
        }}
        canEdit={!!(
          currentUser?.role === 'ADMIN' ||
          (profileEmp && allowedCellIds.includes(profileEmp.cellId)) ||
          (profileEmp?.bankId && currentUser?.username && profileEmp.bankId.trim() === currentUser.username.trim())
        )}
      />

      <CellFormModal
        isOpen={isCellModalOpen}
        editingCell={editingCell}
        cellForm={cellForm}
        setCellForm={setCellForm}
        errorMessage={errorMessage}
        onClose={() => setIsCellModalOpen(false)}
        onSubmit={handleCellSubmit}
      />

      <BulkEmployeeImportModal
        isOpen={isBulkEmpModalOpen}
        bulkError={bulkError}
        bulkEmpCellId={bulkEmpCellId}
        setBulkEmpCellId={setBulkEmpCellId}
        bulkEmpText={bulkEmpText}
        setBulkEmpText={setBulkEmpText}
        bulkImporting={bulkImporting}
        isImageImportLoading={isImageImportLoading}
        cells={cells}
        onClose={() => setIsBulkEmpModalOpen(false)}
        onSubmit={handleBulkEmpSubmit}
        onPaste={handleTextareaPaste}
      />

      <BulkCellImportModal
        isOpen={isBulkCellModalOpen}
        bulkCellError={bulkCellError}
        bulkCellText={bulkCellText}
        setBulkCellText={setBulkCellText}
        bulkCellImporting={bulkCellImporting}
        onClose={() => setIsBulkCellModalOpen(false)}
        onSubmit={handleBulkCellSubmit}
      />

      <EmployeeDirectoryPreviewModal
        isOpen={isPreviewOpen}
        iframeUrl={iframeUrl}
        onClose={() => setIsPreviewOpen(false)}
      />

      {/* 5. Bulk Action Floating Bar */}
      <BulkActionToolbar
        selectedCount={selectedEmps.length}
        onClearSelection={() => setSelectedEmps([])}
        onBulkDelete={handleBulkDelete}
      />

      {/* Hidden print iframe */}
      <iframe id="silent-print-iframe" className="hidden" title="silent-print" />

      {/* Confirm Delete Single Employee Dialog */}
      <ConfirmDialog
        isOpen={!!empToDelete}
        title={isEn ? 'Confirm Officer Deletion' : 'কর্মকর্তা মুছে ফেলার নিশ্চিতকরণ'}
        description={
          isEn
            ? `Are you sure you want to delete "${empToDelete?.nameEn || empToDelete?.name}" (${empToDelete?.designationEn || empToDelete?.designation || 'Officer'})? This will also remove all associated duty history.`
            : `আপনি কি নিশ্চিতভাবে "${empToDelete?.name}" (${empToDelete?.designation || 'কর্মকর্তা'})-কে মুছে ফেলতে চান? এর ফলে তার সব ডিউটি হিস্ট্রি ডিলিট হবে।`
        }
        confirmText={isEn ? 'Yes, Delete' : 'হ্যাঁ, মুছে ফেলুন'}
        cancelText={isEn ? 'Cancel' : 'বাতিল'}
        variant="danger"
        onConfirm={confirmDeleteEmp}
        onCancel={() => setEmpToDelete(null)}
      />

      {/* Confirm Delete Cell Dialog */}
      <ConfirmDialog
        isOpen={!!cellToDelete}
        title={isEn ? 'Confirm Cell Deletion' : 'সেল মুছে ফেলার নিশ্চিতকরণ'}
        description={
          isEn
            ? `Are you sure you want to delete the cell "${cellToDelete?.name}"?`
            : `আপনি কি নিশ্চিতভাবে "${cellToDelete?.name}" সেলটি মুছে ফেলতে চান?`
        }
        confirmText={isEn ? 'Yes, Delete' : 'হ্যাঁ, মুছে ফেলুন'}
        cancelText={isEn ? 'Cancel' : 'বাতিল'}
        variant="danger"
        onConfirm={confirmDeleteCell}
        onCancel={() => setCellToDelete(null)}
      />

      {/* Confirm Bulk Delete Dialog */}
      <ConfirmDialog
        isOpen={isBulkDeleteConfirmOpen}
        title={isEn ? 'Confirm Multiple Officer Deletion' : 'একাধিক কর্মকর্তা মুছে ফেলার নিশ্চিতকরণ'}
        description={
          isEn
            ? `Are you sure you want to delete the selected ${formatNumber(selectedEmps.length)} officers? This will remove all related duty history.`
            : `আপনি কি নিশ্চিতভাবে নির্বাচিত ${formatNumber(selectedEmps.length)} জন কর্মকর্তাকে মুছে ফেলতে চান? এটি মুছে ফেললে সংশ্লিষ্ট সকল ডিউটি হিস্ট্রি ডিলিট হবে।`
        }
        confirmText={isEn ? 'Yes, Delete All' : 'হ্যাঁ, সকলকে মুছুন'}
        cancelText={isEn ? 'Cancel' : 'বাতিল'}
        variant="danger"
        onConfirm={confirmBulkDelete}
        onCancel={() => setIsBulkDeleteConfirmOpen(false)}
      />
    </div>
  );
}

export default function EmployeesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 space-y-6">
          <CardSkeleton count={3} />
          <TableSkeleton rows={6} columns={4} />
        </div>
      }
    >
      <EmployeesPageContent />
    </Suspense>
  );
}
