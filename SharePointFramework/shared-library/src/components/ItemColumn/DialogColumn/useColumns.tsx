import React, { useMemo } from 'react'
import * as strings from 'SharedLibraryStrings'
import { getFluentIcon } from '../../../icons'
import { IListColumn, ITrendIcon } from '../../../types'
import { TREND_ICON_SIZE } from '../TrendColumn'

/**
 * Defines the value, comment, trend and date columns of measurement history, for the dialog's
 * `ListGrid`: the value, comment and date as their text, which the grid titles with the whole
 * text, and the achievement with its trend icon. The same array on every render: new columns
 * make the grid size them again.
 */
export const useColumns = (): IListColumn[] =>
  useMemo(
    () => [
      {
        key: 'measurementValue',
        fieldName: 'ValueDisplay',
        name: strings.MeasurementValueLabel,
        minWidth: 60,
        maxWidth: 80
      },
      {
        key: 'comment',
        fieldName: 'Comment',
        name: strings.MeasurementCommentLabel,
        minWidth: 100,
        maxWidth: 180
      },
      {
        key: 'achievement',
        name: strings.MeasurementAchievementLabel,
        minWidth: 80,
        maxWidth: 100,
        onRender: (item) => {
          const icon: ITrendIcon | undefined = item.TrendIcon
          return (
            <span
              title={item.Achievement}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', width: 20 }}>
                {icon &&
                  getFluentIcon(icon.iconName, {
                    color: icon.color,
                    size: TREND_ICON_SIZE,
                    filled: true
                  })}
              </span>
              {item.AchievementDisplay}
            </span>
          )
        }
      },
      {
        key: 'date',
        fieldName: 'DateDisplay',
        name: strings.MeasurementDateLabel,
        minWidth: 80,
        maxWidth: 110
      }
    ],
    []
  )
