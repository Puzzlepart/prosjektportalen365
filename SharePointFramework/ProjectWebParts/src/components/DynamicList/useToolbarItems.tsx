import { useMemo, useContext, useCallback } from 'react'
import { DynamicListContext } from './context'
import {
  ListMenuItem,
  ItemFieldValues,
  ListMenuItemDivider,
  customLightTheme,
  fetchSingleItem,
  format
} from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import { DocumentLibraryViewMode, CustomActionType, ICustomAction } from './types'
import {
  FilterRegular,
  AddRegular,
  EditRegular,
  DeleteRegular,
  ContentView24Filled,
  ContentView24Regular,
  ArrowLeftRegular,
  bundleIcon
} from '@fluentui/react-icons'
import '@pnp/sp/lists'
import '@pnp/sp/items'
import '@pnp/sp/folders'
import '@pnp/sp/files'
import '@pnp/sp/files/folder'
import type { IFileInfo } from '@pnp/sp/files'
import _ from 'lodash'
import {
  getExportButtonText,
  useExcelExport,
  useCustomActionDialog,
  useFileUpload,
  useNotify
} from './hooks'
import { getListReadSources } from './data/listReadSources'
import {
  getSelectedItems,
  stampSiteIdFieldsOnFile,
  buildCustomActionPayload,
  isCorsError
} from './utils/listOperationUtils'
import { goBack } from './utils/navigation'
import * as React from 'react'
import {
  Toaster,
  useToastController,
  useId,
  Toast,
  ToastTitle,
  ToastBody,
  FluentProvider,
  IdPrefixProvider,
  SearchBoxProps
} from '@fluentui/react-components'
import * as strings from 'ProjectWebPartsStrings'

const Icons = {
  ContentView: bundleIcon(ContentView24Filled, ContentView24Regular)
}

/** Builds view controls and permission-aware list, document and custom actions. */
export function useToolbarItems(isSingleView: boolean = false, showNewButton: boolean = true) {
  const context = useContext(DynamicListContext)
  // The web part's toaster, which a drop on the library and every action tell in.
  const toasterId = context.toasterId
  const exportToExcel = useExcelExport(toasterId)
  const fluentProviderId = useId('fp-dynamic-list-actions')
  const { dispatchToast } = useToastController(toasterId)
  const { openDialog, dialogComponent, toasterId: dialogToasterId } = useCustomActionDialog()
  const notify = useNotify()
  const uploadFiles = useFileUpload()
  // Each failure an action shows is counted once for usage statistics, by its error code.
  const telemetry = useTelemetry()

  const checkedValues = useMemo(() => {
    const viewMode =
      context.state.documentLibraryViewMode ||
      context.props.documentLibraryViewMode ||
      DocumentLibraryViewMode.Folders

    return {
      views: [context.state.currentView?.id],
      documentViewMode: [viewMode]
    }
  }, [
    context.state.currentView?.id,
    context.state.documentLibraryViewMode,
    context.props.documentLibraryViewMode
  ])

  /** Selects a view before scheduling its data refresh. */
  const onViewChange = useCallback(
    async (viewId: string) => {
      if (viewId === context.state.currentView?.id) return

      context.setState({ isChangingView: true })

      const selectedView = context.state.views?.find((v) => v.id === viewId)
      if (!selectedView) return

      context.setState({
        currentView: selectedView,
        isChangingView: false
      })

      setTimeout(() => {
        context.setState({ refetch: Date.now() })
      }, 0)
    },
    [context.state, context.setState]
  )

  /** Confirms deletion and removes successfully deleted rows without a full refetch. */
  const deleteItems = useCallback(async () => {
    if (!context.props.listName) return

    const selectedCount = context.state.selectedItems.length
    const confirmMessage =
      selectedCount === 1
        ? strings.DynamicList.ConfirmDelete.replace('{0}', selectedCount.toString())
        : strings.DynamicList.ConfirmDeleteMultiple.replace('{0}', selectedCount.toString())

    const confirmed = window.confirm(confirmMessage)

    if (!confirmed) return

    const list = context.web.lists.getByTitle(context.props.listName)

    const selected = getSelectedItems(context)

    try {
      await Promise.all(
        selected.map(async (item: any) => {
          if (item?.Id) {
            await list.items.getById(item.Id).delete()
          }
        })
      )
    } catch (error) {
      telemetry.trackError(error)
      console.error('[DynamicList] Error deleting items:', error)
      notify('error', strings.DynamicList.DeleteFailed, error?.message)
      return
    }

    const deletedItemIds = new Set(selected.map((item: any) => item?.Id).filter(Boolean))
    const updatedListItems = context.state.data.listItems.filter(
      (item: any) => !deletedItemIds.has(item.Id)
    )

    notify(
      'success',
      selected.length === 1
        ? strings.DynamicList.ItemDeleted
        : format(strings.DynamicList.ItemsDeleted, selected.length)
    )
    context.setState({
      selectedItems: [],
      data: {
        ...context.state.data,
        listItems: updatedListItems
      }
    })
  }, [context.state, context.props, context.setState, notify, telemetry])

  /** Closes the item editor, clears selection and requests fresh list data. */
  const dismissPanel = useCallback(() => {
    context.setState({
      selectedItems: [],
      refetch: Date.now(),
      panel: null
    })
  }, [context.setState])

  /** Closes the editor and inserts the freshly fetched item without reloading the list. */
  const dismissPanelWithNewItem = useCallback(
    async (itemId: number) => {
      try {
        const transformedItem = await fetchSingleItem(
          context.props,
          getListReadSources(context.web),
          itemId,
          context.state.data?.listColumns
        )

        const updatedListItems = [transformedItem, ...(context.state.data?.listItems || [])]

        context.setState({
          selectedItems: [],
          panel: null,
          data: {
            ...context.state.data,
            listItems: updatedListItems
          }
        })
      } catch (error) {
        console.error('[DynamicList] Error fetching new item:', error)
        dismissPanel()
      }
    },
    [context.props, context.state.data, context.setState, context.web, dismissPanel]
  )

  /** Creates an Office document in the current or project-specific folder. */
  const createDocument = useCallback(
    async (documentType: 'word' | 'excel' | 'powerpoint') => {
      if (!context.props.listName) return

      try {
        const list = context.web.lists.getByTitle(context.props.listName)
        let folderPath = context.state.currentFolderPath || ''

        if (context.props.useProjectFolder && context.state.isDocumentLibrary) {
          const projectFolderName = context.props.webTitle
          if (projectFolderName) {
            try {
              await list.rootFolder.folders.getByUrl(projectFolderName)()
            } catch {
              await list.rootFolder.folders.addUsingPath(projectFolderName)
            }
            if (!folderPath) {
              folderPath = projectFolderName
            } else if (
              !folderPath.startsWith(projectFolderName + '/') &&
              folderPath !== projectFolderName
            ) {
              folderPath = `${projectFolderName}/${folderPath}`
            }
          }
        }

        const listData = await list.select('RootFolder/ServerRelativeUrl').expand('RootFolder')()
        const listRootPath = listData.RootFolder.ServerRelativeUrl

        const timestamp = new Date().getTime()

        let fileName: string
        let contentType: string

        switch (documentType) {
          case 'word':
            fileName = strings.DynamicList.NewWordDocument.replace('{0}', timestamp.toString())
            contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            break
          case 'excel':
            fileName = strings.DynamicList.NewExcelWorkbook.replace('{0}', timestamp.toString())
            contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            break
          case 'powerpoint':
            fileName = strings.DynamicList.NewPowerPointPresentation.replace(
              '{0}',
              timestamp.toString()
            )
            contentType =
              'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            break
        }

        const emptyFile = new Blob([], { type: contentType })
        let addedFile: IFileInfo
        if (folderPath) {
          const folderServerRelativeUrl = `${listRootPath}/${folderPath}`
          sessionStorage.DEBUG ||
            (DEBUG &&
              console.log('[useToolbarItems.createDocument] Creating in folder:', {
                listName: context.props.listName,
                folderPath,
                folderServerRelativeUrl
              }))
          const targetFolder = context.web.getFolderByServerRelativePath(folderServerRelativeUrl)
          addedFile = await targetFolder.files.addUsingPath(fileName, emptyFile, {
            Overwrite: true
          })
        } else {
          addedFile = await list.rootFolder.files.addUsingPath(fileName, emptyFile, {
            Overwrite: true
          })
        }

        if (context.props.useSiteIdFiltering && addedFile) {
          await stampSiteIdFieldsOnFile(
            context.web,
            addedFile,
            context.props.siteId,
            context.props.webTitle
          )
        }

        notify('success', format(strings.DynamicList.DocumentCreated, fileName))
        context.setState({ refetch: Date.now() })
      } catch (error) {
        telemetry.trackError(error)
        console.error('Error creating document:', error)
        notify('error', strings.DynamicList.DocumentCreateFailed, error?.message)
      }
    },
    [context.props, context.state.currentFolderPath, context.setState, notify, telemetry]
  )

  /** Creates or updates a list item, then closes the editor and refreshes the list. */
  const saveItem = useCallback(
    async (itemId: number | null, properties: Record<string, any>) => {
      if (!context.props.listName) return

      const list = context.web.lists.getByTitle(context.props.listName)

      try {
        if (itemId) {
          await list.items.getById(itemId).update(properties)
          dismissPanel()
        } else {
          if (context.props.useSiteIdFiltering) {
            const siteId = context.props.siteId
            const siteTitle = context.props.webTitle
            if (siteId) {
              properties.GtSiteId = siteId
            }
            if (siteTitle) {
              properties.GtSiteTitle = siteTitle
            }
          }

          const result = await list.items.add(properties)
          const newItemId = result.ID

          await dismissPanelWithNewItem(newItemId)
        }
      } catch (error) {
        // The panel that called shows the error: it is counted here, once.
        telemetry.trackError(error)
        console.error('[DynamicList] Error saving item:', error)
        throw error
      }
    },
    [context.props, dismissPanel, dismissPanelWithNewItem, telemetry]
  )

  /** Posts the selected items to a trigger action and reports its outcome. */
  const handleTriggerAction = useCallback(
    async (action: ICustomAction) => {
      if (!action.hookUrl) {
        dispatchToast(
          <Toast appearance='inverted'>
            <ToastTitle>{strings.DynamicList.ConfigurationError}</ToastTitle>
            <ToastBody>{strings.DynamicList.HookUrlNotConfigured}</ToastBody>
          </Toast>,
          { intent: 'error' }
        )
        return
      }

      const selected = getSelectedItems(context)

      if (selected.length === 0) {
        dispatchToast(
          <Toast appearance='inverted'>
            <ToastTitle>{strings.DynamicList.NoItemsSelected}</ToastTitle>
            <ToastBody>{strings.DynamicList.NoItemsSelectedMessage}</ToastBody>
          </Toast>,
          { intent: 'warning' }
        )
        return
      }

      try {
        const payload = buildCustomActionPayload(context, action.name, selected)

        const response = await fetch(action.hookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        })

        if (!response.ok) {
          // The status goes on the error too, so usage statistics count the failure by it.
          throw Object.assign(new Error(`HTTP error! status: ${response.status}`), {
            status: response.status
          })
        }

        const result = await response.json().catch(() => ({ success: true }))

        dispatchToast(
          <Toast appearance='inverted'>
            <ToastTitle>{action.name}</ToastTitle>
            <ToastBody>
              {strings.DynamicList.ActionCompleted.replace('{0}', result.message || 'OK')}
            </ToastBody>
          </Toast>,
          { intent: 'success' }
        )

        context.setState({ refetch: Date.now(), selectedItems: [] })
      } catch (error) {
        telemetry.trackError(error)
        console.error('Error executing trigger action:', error)
        const errorMessage = isCorsError(error)
          ? strings.DynamicList.CorsError
          : strings.DynamicList.CouldNotExecuteAction.replace('{0}', error.message)

        dispatchToast(
          <Toast appearance='inverted'>
            <ToastTitle>{strings.DynamicList.ActionFailed}</ToastTitle>
            <ToastBody>{errorMessage}</ToastBody>
          </Toast>,
          { intent: 'error' }
        )
      }
    },
    [context.state, context.props, context.setState, telemetry]
  )

  const menuItems = useMemo<ListMenuItem[]>(() => {
    const items: ListMenuItem[] = []

    const isInFolder = context.state.isDocumentLibrary && context.state.currentFolderPath
    const showBackButton = context.state.isDrilledDown || isInFolder

    if (showBackButton) {
      items.push(
        new ListMenuItem(strings.DynamicList.Back, strings.DynamicList.BackToListView)
          .setIcon(ArrowLeftRegular)
          .setOnClick(() => goBack(context))
      )
    }

    if (context.state.isDocumentLibrary && showNewButton) {
      const documentMenuItems: ListMenuItem[] = []

      if (context.props.showNewWordButton !== false) {
        documentMenuItems.push(
          new ListMenuItem(strings.DynamicList.WordDocument)
            .setIcon('WordDocument')
            .setOnClick(async () => {
              await createDocument('word')
            })
        )
      }

      if (context.props.showNewExcelButton !== false) {
        documentMenuItems.push(
          new ListMenuItem(strings.DynamicList.ExcelWorkbook)
            .setIcon('ExcelDocument')
            .setOnClick(async () => {
              await createDocument('excel')
            })
        )
      }

      if (context.props.showNewPowerPointButton !== false) {
        documentMenuItems.push(
          new ListMenuItem(strings.DynamicList.PowerPointPresentation)
            .setIcon('PowerPointDocument')
            .setOnClick(async () => {
              await createDocument('powerpoint')
            })
        )
      }

      if (context.props.showUploadButton !== false) {
        documentMenuItems.push(
          new ListMenuItem(strings.DynamicList.UploadFile).setIcon('Upload').setOnClick(() => {
            const input = document.createElement('input')
            input.type = 'file'
            input.multiple = true
            input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx'
            input.onchange = async (e: any) => {
              const files = Array.from(e.target.files || []) as File[]
              if (files.length > 0) {
                await uploadFiles(files)
              }
            }
            input.click()
          })
        )
      }

      if (documentMenuItems.length > 0) {
        items.push(
          new ListMenuItem(strings.DynamicList.New, strings.DynamicList.NewDocumentOrUpload)
            .setDisabled(!context.state.permissions?.canAdd)
            .setIcon(AddRegular)
            .setItems(documentMenuItems)
        )
      }
    } else if (
      showNewButton &&
      !context.state.isDocumentLibrary &&
      context.props.showNewButton !== false
    ) {
      items.push(
        new ListMenuItem(strings.DynamicList.NewItem, strings.DynamicList.CreateNewItem)
          .setDisabled(!context.state.permissions?.canAdd)
          .setIcon(AddRegular)
          .setOnClick(() => {
            const fieldValues = new ItemFieldValues()
            const fields = context.state.data?.fields || []

            context.setState({
              panel: {
                headerText: strings.DynamicList.NewItem,
                fieldValues: fieldValues,
                submit: {
                  onSubmit: async ({ properties }) => {
                    await saveItem(null, properties)
                  }
                }
              }
            })
          })
      )
    }

    if (!context.state.isDocumentLibrary && context.props.showEditButton !== false) {
      items.push(
        new ListMenuItem(strings.DynamicList.EditItem, strings.DynamicList.EditSelectedItem)
          .setIcon(EditRegular)
          .setDisabled(
            !context.state.permissions?.canEdit ||
              !context.state.selectedItems ||
              context.state.selectedItems.length !== 1
          )
          .setOnClick(() => {
            const selected = getSelectedItems(context)

            const item = _.first(selected)
            if (item) {
              const fieldValues = new ItemFieldValues(item)
              context.setState({
                panel: {
                  headerText: strings.DynamicList.EditItem,
                  fieldValues,
                  submit: {
                    onSubmit: async ({ properties }) => {
                      await saveItem(fieldValues.id, properties)
                    }
                  }
                }
              })
            }
          })
      )
    }

    return items
  }, [isSingleView, showNewButton, context.state, context.props, saveItem])

  // The search box beside the toolbar (the shared `ListHeader`), named by what it searches, the
  // text it shows; its clear button empties the search through `onChange`.
  const searchBox = useMemo<SearchBoxProps | undefined>(() => {
    if (isSingleView || !context.props.showSearchBox) return undefined
    return {
      placeholder: strings.DynamicList.SearchIn.replace(
        '{0}',
        context.state.currentView?.title?.toLowerCase() ||
          context.state.data?.listTitle?.toLowerCase() ||
          strings.DynamicList.DefaultListName
      ),
      value: context.state.searchTerm || '',
      onChange: (_event, { value }) => context.setState({ searchTerm: value }),
      disabled: context.state.isLoading || _.isEmpty(context.state.data?.listItems)
    }
  }, [isSingleView, context.props.showSearchBox, context.state, context.setState])

  const farMenuItems = useMemo<ListMenuItem[]>(() => {
    const items: ListMenuItem[] = []

    if (
      context.props.showCustomActions !== false &&
      context.props.customActions &&
      context.props.customActions.length > 0
    ) {
      const sortedActions = [...context.props.customActions].sort((a, b) => {
        const orderA = a.order ?? 100
        const orderB = b.order ?? 100
        return orderA - orderB
      })

      sortedActions.forEach((action: ICustomAction) => {
        const actionType = action.actionType as CustomActionType
        const hasSelectedItems =
          context.state.selectedItems && context.state.selectedItems.length > 0

        items.push(
          new ListMenuItem(action.name, action.description || action.name)
            .setIcon(action.icon || 'Robot')
            .setDisabled(!hasSelectedItems)
            .setOnClick(() => {
              if (actionType === CustomActionType.Trigger) {
                void handleTriggerAction(action)
              } else if (actionType === CustomActionType.Dialog) {
                void openDialog(action)
              }
            })
        )
      })
    }

    if (
      !isSingleView &&
      !context.state.isDocumentLibrary &&
      context.props.showExportButton !== false
    ) {
      const selectedCount = context.state.selectedItems?.length || 0
      const tooltipText = getExportButtonText(selectedCount)

      items.push(
        new ListMenuItem(selectedCount > 0 ? selectedCount.toString() : undefined, tooltipText)
          // Named by what it does, not by the count it shows (WCAG 2.4.6); the name holds it.
          .setAriaLabel(tooltipText)
          .setIcon('ExcelLogoInverse')
          .setOnClick(exportToExcel)
          .setDisabled(
            context.state.isExporting ||
              context.state.isLoading ||
              _.isEmpty(context.state.data?.listItems)
          )
          .setStyle({ color: '#10793F' })
      )
    }

    if (!isSingleView && context.props.showViewSelector && context.state.views?.length > 0) {
      const viewMenuItems: ListMenuItem[] = []

      if (context.state.isDocumentLibrary && context.props.showViewModeToggle !== false) {
        viewMenuItems.push(
          new ListMenuItem(strings.DynamicList.FolderView)
            .makeCheckable({
              name: 'documentViewMode',
              value: DocumentLibraryViewMode.Folders
            })
            .setOnClick(() => {
              context.setState({
                documentLibraryViewMode: DocumentLibraryViewMode.Folders
              })
            }),
          new ListMenuItem(strings.DynamicList.FlatView)
            .makeCheckable({
              name: 'documentViewMode',
              value: DocumentLibraryViewMode.Flat
            })
            .setOnClick(() => {
              context.setState({
                documentLibraryViewMode: DocumentLibraryViewMode.Flat
              })
            }),
          ListMenuItemDivider
        )
      }

      const regularViews = context.state.views.map((view) =>
        new ListMenuItem(
          view.isDefault ? `${view.title}${strings.DynamicList.Default}` : view.title
        )
          .makeCheckable({
            name: 'views',
            value: view.id
          })
          .setOnClick(() => {
            void onViewChange(view.id)
          })
      )

      viewMenuItems.push(...regularViews)

      items.push(
        new ListMenuItem(
          context.state.currentView?.title || strings.DynamicList.SelectView,
          strings.DynamicList.SelectViewTooltip
        )
          .setIcon(Icons.ContentView)
          .makeShrinkable()
          .setDisabled(context.state.isChangingView)
          .setItems(viewMenuItems, checkedValues)
      )
    }

    if (context.props.showRefreshButton !== false) {
      items.push(
        new ListMenuItem(null, strings.DynamicList.Refresh).setIcon('ArrowSync').setOnClick(() => {
          context.setState({
            isRefetching: true,
            refetch: new Date().getTime()
          })
        })
      )
    }

    if (context.props.showDeleteButton !== false) {
      items.push(
        new ListMenuItem(strings.DynamicList.Delete, strings.DynamicList.DeleteSelectedItems)
          .setIcon(DeleteRegular)
          .setDisabled(
            !context.state.permissions?.canDelete ||
              !context.state.selectedItems ||
              context.state.selectedItems.length === 0
          )
          .setOnClick(() => {
            void deleteItems()
          })
      )
    }

    if (!isSingleView && context.props.showFilters) {
      items.push(
        new ListMenuItem(null, strings.DynamicList.ShowHideFilters)
          .setIcon(FilterRegular)
          .setOnClick(() => {
            context.setState({ showFilterPanel: !context.state.showFilterPanel })
          })
      )
    }

    return items
  }, [
    isSingleView,
    context.state,
    context.props,
    checkedValues,
    onViewChange,
    deleteItems,
    exportToExcel
  ])

  const filterPanelProps = useMemo(
    () =>
      context.props.showFilters
        ? {
            open: context.state.showFilterPanel,
            filters: context.state.filters || [],
            onClose: () => context.setState({ showFilterPanel: false }),
            onFilterChange: (column: any, selectedItems: any[]) => {
              const newActiveFilters = { ...context.state.activeFilters }

              if (selectedItems.length > 0) {
                newActiveFilters[column.fieldName] = selectedItems.map((i) => i.value)
              } else {
                delete newActiveFilters[column.fieldName]
              }

              const newFilters = context.state.filters?.map((f) => {
                if (column.key === f.column.key) {
                  return {
                    ...f,
                    items: f.items.map((item) => ({
                      ...item,
                      selected: selectedItems.some((si) => si.value === item.value)
                    }))
                  }
                }
                return f
              })

              context.setState({
                activeFilters: newActiveFilters,
                filters: newFilters
              })
            }
          }
        : null,
    [context.state, context.props]
  )

  return {
    menuItems,
    farMenuItems,
    filterPanelProps,
    searchBox,
    customActionDialog: dialogComponent,
    toaster: (
      <>
        <IdPrefixProvider value={fluentProviderId}>
          <FluentProvider theme={customLightTheme}>
            <Toaster toasterId={toasterId} />
          </FluentProvider>
        </IdPrefixProvider>
        <IdPrefixProvider value={`${fluentProviderId}-dialog`}>
          <FluentProvider theme={customLightTheme}>
            <Toaster toasterId={dialogToasterId} />
          </FluentProvider>
        </IdPrefixProvider>
      </>
    )
  }
}
