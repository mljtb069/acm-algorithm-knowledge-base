import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from './uiStore';

describe('uiStore', () => {
  beforeEach(() => {
    useUiStore.setState({
      activeDialog: null,
      confirmState: null,
      searchQuery: '',
      categoryFilter: '',
      toastMessage: null,
      categoryExportState: null,
    });
  });

  describe('openDialog / closeDialog', () => {
    it('should open a dialog', () => {
      useUiStore.getState().openDialog('import');
      expect(useUiStore.getState().activeDialog).toBe('import');
    });

    it('should close dialog and clear categoryExportState', () => {
      useUiStore.setState({ categoryExportState: { category: 'DP' } });
      useUiStore.getState().openDialog('import');
      useUiStore.getState().closeDialog();
      expect(useUiStore.getState().activeDialog).toBeNull();
      expect(useUiStore.getState().categoryExportState).toBeNull();
    });
  });

  describe('showToast / clearToast', () => {
    it('should set and clear toast message', () => {
      useUiStore.getState().showToast('Test message');
      expect(useUiStore.getState().toastMessage).toBe('Test message');

      useUiStore.getState().clearToast();
      expect(useUiStore.getState().toastMessage).toBeNull();
    });
  });

  describe('setSearchQuery', () => {
    it('should update search query', () => {
      useUiStore.getState().setSearchQuery('graph');
      expect(useUiStore.getState().searchQuery).toBe('graph');
    });
  });

  describe('setCategoryFilter', () => {
    it('should update category filter', () => {
      useUiStore.getState().setCategoryFilter('图论');
      expect(useUiStore.getState().categoryFilter).toBe('图论');
    });
  });

  describe('showConfirm', () => {
    it('should set confirm state and open confirmDelete dialog', () => {
      const onConfirm = () => {};
      useUiStore.getState().showConfirm('删除', '确认删除？', onConfirm);
      expect(useUiStore.getState().confirmState).toEqual({
        title: '删除',
        message: '确认删除？',
        onConfirm,
      });
      expect(useUiStore.getState().activeDialog).toBe('confirmDelete');
    });

    it('should clear confirm state', () => {
      useUiStore.getState().showConfirm('x', 'y', () => {});
      useUiStore.getState().clearConfirm();
      expect(useUiStore.getState().confirmState).toBeNull();
    });
  });

  describe('openCategoryExport', () => {
    it('should open categoryExport dialog with category', () => {
      useUiStore.getState().openCategoryExport('动态规划');
      expect(useUiStore.getState().activeDialog).toBe('categoryExport');
      expect(useUiStore.getState().categoryExportState).toEqual({
        category: '动态规划',
      });
    });
  });
});
