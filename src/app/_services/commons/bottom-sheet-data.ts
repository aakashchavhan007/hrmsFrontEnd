export class BottomSheetData {

    static  allListData: any[] = [
        //Index-0
        {
            title: "Options",
            list: [
                // { label: 'Add to Starred', icon: 'star_border' },
                // { label: 'Share', icon: 'share' },
                // { label: 'Manage Access', icon: 'group' },
                // { label: 'Make Available Offline', icon: 'cloud_off' },
                // { label: 'Details', icon: 'info' },
                // { label: 'Copy Link', icon: 'link' },
                // { label: 'Send a Copy', icon: 'forward' },
                // { label: 'Make a Copy', icon: 'content_copy' },
                // { label: 'Download', icon: 'download' },
                { label: 'Select', icon: 'check_box' },
                { label: 'Edit', icon: 'edit' },
                { label: 'Delete', icon: 'delete' }
            ]
        },//0
        //Index-1
        {
            title: "Sort Data",
            list: [
                { label: 'Id',direction:'A → Z', icon: 'star_border',sortBy:'id',sortDir:'asc' },
                { label: 'Id',direction:'Z → A', icon: 'share',sortBy:'id',sortDir:'desc' },
                { label: 'Name',direction:'A → Z', icon: 'group',sortBy:'id',sortDir:'asc' },
                { label: 'Name',direction:'Z → A', icon: 'cloud_off',sortBy:'id',sortDir:'desc' },
            ]
        },//1
    ]
}