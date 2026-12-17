import {
  IPropertyPaneConfiguration,
  PropertyPaneDropdown,
  PropertyPaneSlider,
  PropertyPaneTextField,
  PropertyPaneToggle
} from '@microsoft/sp-property-pane'
import { CalloutTriggers } from '@pnp/spfx-property-controls/lib/PropertyFieldHeader'
import { PropertyFieldToggleWithCallout } from '@pnp/spfx-property-controls/lib/PropertyFieldToggleWithCallout'
import React from 'react'
import {
  IProjectPhasesProps,
  PROJECT_PHASES_DEFAULT_PROPS,
  ProjectPhases
} from 'components/ProjectPhases'
import * as strings from 'ProjectWebPartsStrings'
import { BaseProjectWebPart } from '../baseProjectWebPart'

/** Hosts the phase selector and configures phase changes, archiving and hooks. */
export default class ProjectPhasesWebPart extends BaseProjectWebPart<IProjectPhasesProps> {
  private _fields: { Title: string; InternalName: string }[] = []

  public async onInit() {
    await super.onInit()
    this._fields = await this.sp.web.fields

      .filter("TypeAsString eq 'TaxonomyFieldType'")
      .select('Title', 'InternalName')()
  }

  public render(): void {
    this.renderComponent(ProjectPhases)
  }

  public getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          displayGroupsAsAccordion: true,
          groups: [
            {
              groupName: strings.GeneralGroupName,
              groupFields: [
                PropertyPaneToggle('syncPropertiesAfterPhaseChange', {
                  label: strings.SyncPropertiesAfterPhaseChangeFieldLabel
                }),
                PropertyPaneToggle('showSubText', {
                  label: strings.ShowSubTextFieldLabel
                }),
                PropertyPaneSlider('subTextTruncateLength', {
                  label: strings.SubTextTruncateLengthFieldLabel,
                  min: 10,
                  // Long enough for a sub text that holds a phase's whole name; 50 by default.
                  max: 120,
                  step: 2,
                  showValue: true,
                  disabled: !this.properties.showSubText
                }),
                PropertyPaneSlider('commentMinLength', {
                  label: strings.CommentMinLengthFieldLabel,
                  min: 0,
                  max: 20,
                  step: 1,
                  showValue: true,
                  // Existing instances have no stored value, so show the effective default
                  value:
                    this.properties.commentMinLength ??
                    PROJECT_PHASES_DEFAULT_PROPS.commentMinLength
                }),
                PropertyPaneToggle('showDecisionPoints', {
                  label: strings.ShowDecisionPointsFieldLabel,
                  // Existing instances have no stored value, so show the effective default
                  checked:
                    this.properties.showDecisionPoints ??
                    PROJECT_PHASES_DEFAULT_PROPS.showDecisionPoints
                }),
                PropertyPaneToggle('useStartArrow', {
                  label: strings.PhaseUseStartArrowLabel
                }),
                PropertyPaneToggle('useEndArrow', {
                  label: strings.PhaseUseEndArrowLabel
                }),

                PropertyPaneToggle('showPhaseSitePageMessage', {
                  label: strings.ShowPhaseSitePageMessageLabel
                }),
                PropertyPaneDropdown('phaseField', {
                  label: strings.PhaseFieldFieldLabel,
                  options: this._fields.map((f) => ({
                    key: f.InternalName,
                    text: `${f.Title} (${f.InternalName})`
                  }))
                })
              ]
            },
            {
              groupName: strings.ViewsGroupName,
              groupFields: [
                PropertyPaneTextField('currentPhaseViewName', {
                  label: strings.CurrentPhaseViewNameFieldLabel
                })
              ]
            },
            {
              groupName: strings.AdvancedGroupName,
              groupFields: [
                PropertyFieldToggleWithCallout('useDynamicHomepage', {
                  calloutTrigger: CalloutTriggers.Click,
                  key: 'useDynamicHomepageFieldId',
                  label: strings.UseDynamicHomepageFieldLabel,
                  onText: strings.ToggleOnText,
                  offText: strings.ToggleOffText,
                  calloutWidth: 430,
                  calloutContent: React.createElement(
                    'p',
                    {},
                    strings.UseDynamicHomepageCalloutText
                  ),
                  checked: this.properties.useDynamicHomepage
                }),
                PropertyFieldToggleWithCallout('usePhaseHooks', {
                  calloutTrigger: CalloutTriggers.Click,
                  key: 'usePhaseHooksFieldId',
                  label: strings.UsePhaseHooksFieldLabel,
                  onText: strings.ToggleOnText,
                  offText: strings.ToggleOffText,
                  calloutWidth: 430,
                  calloutContent: React.createElement('p', {}, strings.UsePhaseHooksCalloutText),
                  checked: this.properties.usePhaseHooks
                }),
                PropertyPaneTextField('hookUrl', {
                  label: strings.HookUrlFieldLabel,
                  description: strings.HookUrlFieldDescription
                }),
                PropertyPaneTextField('hookAuth', {
                  label: strings.HookAuthFieldLabel,
                  description: strings.HookAuthFieldDescription
                }),
                PropertyPaneToggle('useArchive', {
                  label: strings.UseArchiveFieldLabel
                }),
                PropertyPaneTextField('hookArchiveUrl', {
                  label: strings.HookArchiveUrlFieldLabel,
                  description: strings.HookArchiveUrlFieldDescription,
                  disabled: !this.properties.useArchive
                }),
                PropertyPaneTextField('hookArchiveAuth', {
                  label: strings.HookArchiveAuthFieldLabel,
                  description: strings.HookArchiveAuthFieldDescription,
                  disabled: !this.properties.useArchive
                })
              ]
            }
          ]
        }
      ]
    }
  }
}
