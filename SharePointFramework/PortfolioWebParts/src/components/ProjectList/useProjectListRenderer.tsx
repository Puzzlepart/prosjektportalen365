import { Skeleton, SkeletonItem } from '@fluentui/react-components'
import { ProjectListModel } from 'pp365-shared-library'
import React, { CSSProperties, FC } from 'react'
import AutoSizer from 'react-virtualized-auto-sizer'
import { FixedSizeList, ListChildComponentProps } from 'react-window'
import { AwaitingSetupCard } from './AwaitingSetupCard'
import { List, ListContext } from './List'
import { ProjectCard, ProjectCardContext } from './ProjectCard'
import styles from './ProjectList.module.scss'
import { IProjectListContext } from './context'
import { CARD_GAP, CARD_WIDTH_VARIABLE, getCardLayout, getScrollbarWidth } from './cardLayout'

const SKELETON_CARD_COUNT = 12

/** A row of cards' height, and the most the list of cards shows before it scrolls. */
const ROW_HEIGHT = 290
const MAX_LIST_HEIGHT = 880

/** What a row of cards gets: the projects shown, how many fit a row, and how a card's context is made. */
interface IProjectRowData {
  projects: ProjectListModel[]
  itemsPerRow: number
  isLoading: boolean
  createCardContext: IProjectListContext['createCardContext']
}

/**
 * A row of project cards, or of their skeletons while the projects load. A component of its own,
 * given to `FixedSizeList` once: an inline function there was a new component on every render of
 * the list, so every row and card was made anew, and the card button that opened the project
 * information was gone when it closed, leaving the focus nowhere to return to (WCAG 2.4.3).
 */
const ProjectRow: FC<ListChildComponentProps<IProjectRowData>> = ({ index, style, data }) => {
  const { projects, itemsPerRow, isLoading, createCardContext } = data
  const first = index * itemsPerRow
  if (isLoading) {
    const count = Math.min(itemsPerRow, Math.max(0, SKELETON_CARD_COUNT - first))
    return (
      <div className={styles.projectRow} style={style}>
        {Array.from({ length: count }).map((_, idx) => (
          <ProjectCardContext.Provider
            key={`skeleton-${first + idx}`}
            value={createCardContext(undefined)}
          >
            <ProjectCard />
          </ProjectCardContext.Provider>
        ))}
      </div>
    )
  }
  return (
    <div className={styles.projectRow} style={style}>
      {projects
        .slice(first, first + itemsPerRow)
        .filter(Boolean)
        .map((project, idx) => (
          <ProjectCardContext.Provider
            key={project.siteId ?? project.url ?? first + idx}
            value={createCardContext(project)}
          >
            {project.isAwaitingSetup ? <AwaitingSetupCard /> : <ProjectCard />}
          </ProjectCardContext.Provider>
        ))}
    </div>
  )
}

/** Render projects as stable virtualized card rows or a list, with loading placeholders. */
export function useProjectListRenderer({
  props,
  state,
  setState,
  createCardContext,
  shouldDisplay
}: IProjectListContext) {
  /**
   * Render projects based on `state.renderMode`.
   */
  const renderProjects = (projects: ProjectListModel[]) => {
    switch (state.renderMode) {
      case 'tiles': {
        return (
          <AutoSizer disableHeight style={{ width: '100%' }}>
            {({ width }) => {
              const isLoading = !state.isDataLoaded
              const displayCount = isLoading ? SKELETON_CARD_COUNT : projects.length
              // Where the rows are more than the list shows, it scrolls, and its scroll bar takes
              // its width from the rows: the cards are laid out in what is left.
              let { itemsPerRow, cardWidth } = getCardLayout(width)
              if (Math.ceil(displayCount / itemsPerRow) * ROW_HEIGHT > MAX_LIST_HEIGHT) {
                ;({ itemsPerRow, cardWidth } = getCardLayout(width, getScrollbarWidth()))
              }
              const itemCount = Math.ceil(displayCount / itemsPerRow)
              const listHeight = Math.ceil(itemCount * 300)

              return (
                <FixedSizeList<IProjectRowData>
                  className={styles.projectsSection}
                  style={
                    { gap: CARD_GAP, [CARD_WIDTH_VARIABLE]: `${cardWidth}px` } as CSSProperties
                  }
                  height={listHeight < MAX_LIST_HEIGHT ? listHeight : MAX_LIST_HEIGHT}
                  itemCount={itemCount}
                  overscanCount={2}
                  itemSize={ROW_HEIGHT}
                  width={width}
                  itemData={{ projects, itemsPerRow, isLoading, createCardContext }}
                >
                  {ProjectRow}
                </FixedSizeList>
              )
            }}
          </AutoSizer>
        )
      }
      case 'list':
      case 'compactList': {
        const size = state.renderMode === 'list' ? 'medium' : 'extra-small'
        const rowHeight = size === 'medium' ? 44 : 32
        if (!state.isDataLoaded) {
          return (
            <div className={styles.listSkeleton} role='presentation' aria-busy='true'>
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={`list-skeleton-${i}`}>
                  <SkeletonItem style={{ width: '100%', height: rowHeight }} />
                </Skeleton>
              ))}
            </div>
          )
        }
        return (
          <ListContext.Provider
            value={{
              ...props,
              projects,
              size,
              shouldDisplay,
              // The panel the cards open, for the title's button.
              onShowProjectInformation: (project) => setState({ showProjectInfo: project })
            }}
          >
            <List />
          </ListContext.Provider>
        )
      }
    }
  }

  return renderProjects
}
