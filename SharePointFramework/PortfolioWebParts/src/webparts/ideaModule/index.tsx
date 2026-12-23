import {
  IPropertyPaneConfiguration,
  PropertyPaneTextField,
  PropertyPaneToggle
} from '@microsoft/sp-property-pane'
import * as strings from 'PortfolioWebPartsStrings'
import { BasePortfolioWebPart } from '../basePortfolioWebPart'
import { IIdeaModuleProps, IdeaModule } from 'components/IdeaModule'

/**
 * Host the idea module: the start page, the overviews and the idea pages of the hub's idea
 * processes, read from the processes' own lists (D27). It reads no search configuration.
 */
export default class IdeaModuleWebPart extends BasePortfolioWebPart<IIdeaModuleProps> {
  public render(): void {
    this.renderComponent<IIdeaModuleProps>(IdeaModule)
  }

  public getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: {
            description: strings.Idea.ModuleTitle
          },
          displayGroupsAsAccordion: true,
          groups: [
            {
              groupName: strings.GeneralGroupName,
              groupFields: [
                PropertyPaneTextField('ideaConfigurationList', {
                  label: strings.Idea.ConfigurationListFieldLabel,
                  description: strings.Idea.ConfigurationListFieldDescription
                }),
                PropertyPaneTextField('hiddenRegFields', {
                  label: strings.Idea.HiddenRegistrationFieldsLabel,
                  description: strings.Idea.HiddenRegistrationFieldsDescription,
                  disabled: true,
                  multiline: true,
                  resizable: true,
                  rows: 1
                }),
                PropertyPaneTextField('hiddenProcFields', {
                  label: strings.Idea.HiddenProcessingFieldsLabel,
                  description: strings.Idea.HiddenProcessingFieldsDescription,
                  disabled: true,
                  multiline: true,
                  resizable: true,
                  rows: 6
                })
              ]
            },
            {
              groupName: strings.CommandBarGroupName,
              groupFields: [
                PropertyPaneToggle('showFilters', {
                  label: strings.ShowFiltersLabel
                }),
                PropertyPaneToggle('showExcelExportButton', {
                  label: strings.ShowExcelExportButtonLabel
                })
              ]
            }
          ]
        }
      ]
    }
  }
}
