/**
 * Reads parts of a PnP provisioning template under `Templates` as plain values, for the tasks and
 * tests that compare one template with another.
 */
const fs = require('fs')
const path = require('path')
const xml2js = require('xml2js')

/** The provisioning template of a file under `Templates`, as xml2js parses it. */
function readTemplate(file) {
    let parsed
    new xml2js.Parser({ async: false }).parseString(
        fs.readFileSync(path.join(__dirname, '..', file), 'utf8'),
        (error, result) => {
            if (error) throw error
            parsed = result
        }
    )
    return parsed['pnp:Provisioning']['pnp:Templates'][0]['pnp:ProvisioningTemplate'][0]
}

/** The term groups of a PnP template, each term set as plain values. */
function readTermGroups(file) {
    return readTemplate(file)['pnp:TermGroups'][0]['pnp:TermGroup'].map(group => ({
        id: group.$.ID,
        name: group.$.Name,
        termSets: group['pnp:TermSets'][0]['pnp:TermSet'].map(termSet => ({
            id: termSet.$.ID,
            name: termSet.$.Name,
            description: termSet.$.Description,
            terms: termSet['pnp:Terms'][0]['pnp:Term'].map(term => ({
                id: term.$.ID,
                sourceTermId: term.$.SourceTermId,
                name: term.$.Name,
                order: term.$.CustomSortOrder,
                labels: (term['pnp:Labels']?.[0]['pnp:Label'] ?? []).map(label => label.$),
                properties: Object.fromEntries(
                    (term['pnp:LocalCustomProperties']?.[0]['pnp:Property'] ?? []).map(property => [
                        property.$.Key,
                        property.$.Value
                    ])
                )
            }))
        }))
    }))
}

/**
 * The data rows of the list at `listUrl` in a PnP template, each row as its field names and the
 * values the template states for them.
 */
function readListRows(file, listUrl) {
    const lists = readTemplate(file)['pnp:Lists'][0]['pnp:ListInstance']
    const list = lists.find(({ $ }) => $.Url === listUrl)
    if (!list) throw new Error(`${file} has no list at ${listUrl}`)
    return list['pnp:DataRows'][0]['pnp:DataRow'].map(row =>
        Object.fromEntries(row['pnp:DataValue'].map(value => [value.$.FieldName, value._ ?? '']))
    )
}

module.exports = { readTermGroups, readListRows }
